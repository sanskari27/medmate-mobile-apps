import { createPresenceApi, parsePresence } from './presence.api';

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createPresenceApi', () => {
  it('posts the duty flag and reads it back', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, { online: true, verificationStatus: 'approved' }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createPresenceApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.setOnline('token', true)).resolves.toEqual({
      online: true,
      onlineSince: null,
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/rider/presence',
    );
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(fetchImpl.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ online: true }));
    expect(parsePresence({ online: false }).online).toBe(false);
    expect(
      parsePresence({ online: true, onlineSince: '2026-12-04T08:05:00.000Z' }).onlineSince,
    ).toBe(Date.parse('2026-12-04T08:05:00.000Z'));
    expect(parsePresence({ online: true, onlineSince: 'later' }).onlineSince).toBeNull();
    expect(parsePresence({ online: true, onlineSince: 1 }).onlineSince).toBeNull();
  });

  it('rejects a refused or unusable response', async () => {
    const refused = jest.fn(async () =>
      json(409, { title: 'Conflict', detail: 'Rider is not approved' }),
    );
    const api = createPresenceApi('http://127.0.0.1:8080', refused as unknown as typeof fetch);
    await expect(api.setOnline('token', true)).rejects.toMatchObject({
      detail: 'Rider is not approved',
    });
    expect(() => parsePresence(null)).toThrow('Presence was not accepted');
    expect(() => parsePresence({ online: 'yes' })).toThrow('Presence was not accepted');
  });
});
