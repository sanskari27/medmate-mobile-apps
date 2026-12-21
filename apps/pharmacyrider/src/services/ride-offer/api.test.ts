import { createRideOfferApi, hydrateRideOffer, parseRideOfferPoll } from './api';
import type { ActiveOrderStore } from '../storage/active-order';

const slim = {
  orderId: '00000000-0000-4000-8000-000000000001',
  earnRupees: 35,
  distanceKm: 0.42,
  expiresAt: '2026-03-01T12:00:45Z',
  status: 'ASSIGNING_RIDER',
};

const order = {
  id: slim.orderId,
  paymentMethod: 'COD',
  lines: [{ qty: 1, requiresPrescription: true }],
  pharmacies: [
    {
      name: 'CityCare Chemists',
      city: 'Bengaluru',
      latitude: 12.97,
      longitude: 77.62,
    },
  ],
  address: { city: 'HSR Sector 4', latitude: 28.4595, longitude: 77.0266 },
};

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as Response;
}

function memory(): ActiveOrderStore {
  let current: string | null = null;
  return {
    async read() {
      return current;
    },
    async write(orderId) {
      current = orderId;
    },
    async clear() {
      current = null;
    },
  };
}

describe('createRideOfferApi', () => {
  it('polls, hydrates, approves, and denies a nearby ride', async () => {
    const store = memory();
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(200, { offer: slim }))
      .mockResolvedValueOnce(json(200, order))
      .mockResolvedValueOnce(json(200, { id: slim.orderId, status: 'RIDER_ASSIGNED' }))
      .mockResolvedValueOnce(json(204, undefined))
      .mockResolvedValueOnce(json(200, { offer: null }));
    const api = createRideOfferApi('http://127.0.0.1:8080/', fetchImpl, store);
    await expect(api.poll('token')).resolves.toMatchObject({
      pollAfterSeconds: 10,
      offer: {
        orderId: slim.orderId,
        earnRupees: 35,
        distanceMeters: 420,
        pharmacyName: 'CityCare Chemists',
        dropArea: 'HSR Sector 4',
        cashOnDelivery: true,
        requiresPrescription: true,
      },
    });
    await api.approve('token', slim.orderId);
    expect(await store.read()).toBe(slim.orderId);
    await expect(api.deny('token', slim.orderId)).resolves.toEqual({
      pollAfterSeconds: 10,
      offer: null,
    });
    const calls = fetchImpl.mock.calls.map((call) => String(call[0]));
    expect(calls).toEqual([
      'http://127.0.0.1:8080/api/v1/rider/ride-offer/poll',
      `http://127.0.0.1:8080/api/v1/rider/orders/${slim.orderId}`,
      `http://127.0.0.1:8080/api/v1/rider/ride-offer/${slim.orderId}/approve`,
      `http://127.0.0.1:8080/api/v1/rider/ride-offer/${slim.orderId}/deny`,
      'http://127.0.0.1:8080/api/v1/rider/ride-offer/poll',
    ]);
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(parseRideOfferPoll({ pollAfterSeconds: 0, offer: null }).pollAfterSeconds).toBe(10);
  });

  it('rejects an unusable offer', async () => {
    const refused = jest.fn(async () =>
      json(409, { title: 'Conflict', detail: 'Ride offer has expired' }),
    );
    const api = createRideOfferApi('http://127.0.0.1:8080', refused as unknown as typeof fetch);
    await expect(api.approve('token', slim.orderId)).rejects.toMatchObject({
      detail: 'Ride offer has expired',
    });
    expect(() => parseRideOfferPoll(null)).toThrow('Ride offer was not accepted');
    expect(() => parseRideOfferPoll({ offer: { orderId: 'x' } })).toThrow(
      'Ride offer was not accepted',
    );
    for (const patch of [
      { orderId: 1 },
      { orderId: '' },
      { earnRupees: 1.5 },
      { distanceKm: -1 },
      { distanceKm: '1' },
      { expiresAt: 1 },
      { expiresAt: '' },
    ]) {
      expect(() => parseRideOfferPoll({ offer: { ...slim, ...patch } })).toThrow(
        'Ride offer was not accepted',
      );
    }
    expect(() => parseRideOfferPoll({ offer: [] })).toThrow('Ride offer was not accepted');
    expect(() => hydrateRideOffer(parseRideOfferPoll({ offer: slim }).offer!, null)).toThrow(
      'Ride offer was not accepted',
    );
    expect(
      hydrateRideOffer(parseRideOfferPoll({ offer: slim }).offer!, {
        pharmacies: 'no',
        address: null,
        lines: [{ requiresPrescription: false }],
        paymentMethod: 'UPI',
      }),
    ).toMatchObject({
      pharmacyName: '',
      dropArea: '',
      cashOnDelivery: false,
      pharmacyLatitude: null,
    });
    expect(() =>
      hydrateRideOffer(parseRideOfferPoll({ offer: slim }).offer!, {
        pharmacies: [{ name: 'CityCare', city: 'Bengaluru', latitude: 200, longitude: 77 }],
        address: null,
        lines: [],
      }),
    ).toThrow('Ride offer was not accepted');
  });
});
