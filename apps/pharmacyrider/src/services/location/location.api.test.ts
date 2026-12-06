import { createLocationApi, parseNextPingSeconds } from './location.api';

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createLocationApi', () => {
  it('posts the fix and reads the next interval', async () => {
    const fetchImpl = jest.fn(async () => json(200, { nextPingSeconds: 10 }));
    const api = createLocationApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.post('token', { latitude: 12.9, longitude: 77.6 })).resolves.toBe(10);
    const calls = fetchImpl.mock.calls as unknown as [string][];
    expect(calls[0]?.[0]).toBe('http://127.0.0.1:8080/api/v1/rider/location');
    expect(parseNextPingSeconds({ nextPingSeconds: 0 })).toBe(10);
    expect(parseNextPingSeconds({ nextPingSeconds: Number.NaN })).toBe(10);
    expect(parseNextPingSeconds(null)).toBe(10);
  });

  it('surfaces a refusal', async () => {
    const fetchImpl = jest.fn(async () =>
      json(409, { title: 'Conflict', detail: 'Go online before sending a location' }),
    );
    const api = createLocationApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.post('token', { latitude: 1, longitude: 2 })).rejects.toMatchObject({
      status: 409,
    });
  });
});
