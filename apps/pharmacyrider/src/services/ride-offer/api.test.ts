import { createRideOfferApi, parseRideOfferPoll } from './api';

const offer = {
  orderId: '00000000-0000-4000-8000-000000000001',
  earnRupees: 35,
  distanceMeters: 420,
  durationSeconds: 900,
  tripMeters: 3700,
  tripDurationSeconds: 900,
  pickupCount: 1,
  pharmacyName: 'CityCare Chemists',
  pharmacyArea: 'Bengaluru',
  dropArea: 'HSR Sector 4',
  requiresPrescription: true,
  expiresAt: '2026-03-01T12:00:45Z',
  pharmacyLatitude: 12.97,
  pharmacyLongitude: 77.62,
  dropLatitude: 28.4595,
  dropLongitude: 77.0266,
  cashOnDelivery: false,
};

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createRideOfferApi', () => {
  it('polls, approves, and denies a nearby ride', async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(200, { pollAfterSeconds: 10, offer }))
      .mockResolvedValueOnce(json(200, { id: offer.orderId, status: 'RIDER_ASSIGNED' }))
      .mockResolvedValueOnce(json(200, { pollAfterSeconds: 10, offer: null }));
    const api = createRideOfferApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.poll('token')).resolves.toEqual({ pollAfterSeconds: 10, offer });
    await api.approve('token', offer.orderId);
    await expect(api.deny('token', offer.orderId)).resolves.toEqual({
      pollAfterSeconds: 10,
      offer: null,
    });
    const calls = fetchImpl.mock.calls.map((call) => String(call[0]));
    expect(calls).toEqual([
      'http://127.0.0.1:8080/api/v1/rider/ride-offer/poll',
      `http://127.0.0.1:8080/api/v1/rider/ride-offer/${offer.orderId}/approve`,
      `http://127.0.0.1:8080/api/v1/rider/ride-offer/${offer.orderId}/deny`,
    ]);
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(parseRideOfferPoll({ pollAfterSeconds: 0, offer: null }).pollAfterSeconds).toBe(10);
  });

  it('rejects an unusable offer', async () => {
    const refused = jest.fn(async () =>
      json(409, { title: 'Conflict', detail: 'Ride offer has expired' }),
    );
    const api = createRideOfferApi('http://127.0.0.1:8080', refused as unknown as typeof fetch);
    await expect(api.approve('token', offer.orderId)).rejects.toMatchObject({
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
      { distanceMeters: -1 },
      { durationSeconds: '1' },
      { tripMeters: 1.2 },
      { tripDurationSeconds: -1 },
      { pickupCount: 1.1 },
      { pharmacyName: 1 },
      { pharmacyArea: 1 },
      { dropArea: 1 },
      { requiresPrescription: 'yes' },
      { expiresAt: 1 },
      { expiresAt: '' },
      { pharmacyLatitude: 'north' },
      { pharmacyLatitude: Number.POSITIVE_INFINITY },
      { pharmacyLatitude: 91 },
      { pharmacyLatitude: -91 },
      { pharmacyLongitude: 181 },
      { pharmacyLatitude: null },
      { dropLatitude: 'north' },
      { dropLatitude: 91 },
      { dropLongitude: 181 },
      { dropLatitude: null },
      { cashOnDelivery: 'yes' },
    ]) {
      expect(() => parseRideOfferPoll({ offer: { ...offer, ...patch } })).toThrow(
        'Ride offer was not accepted',
      );
    }
    expect(() => parseRideOfferPoll({ offer: [] })).toThrow('Ride offer was not accepted');
    expect(
      parseRideOfferPoll({
        offer: {
          ...offer,
          pharmacyLatitude: null,
          pharmacyLongitude: null,
          dropLatitude: null,
          dropLongitude: null,
          cashOnDelivery: true,
        },
      }).offer,
    ).toMatchObject({
      pharmacyLatitude: null,
      pharmacyLongitude: null,
      dropLatitude: null,
      dropLongitude: null,
      cashOnDelivery: true,
    });
  });
});
