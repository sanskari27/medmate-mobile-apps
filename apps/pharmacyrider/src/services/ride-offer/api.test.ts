import { createRideOfferApi, parseRideOfferPoll } from './api';

const offer = {
  orderId: '00000000-0000-4000-8000-000000000001',
  distanceMeters: 420,
  durationSeconds: 900,
  expiresAt: '2026-03-01T12:00:45Z',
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
  });
});
