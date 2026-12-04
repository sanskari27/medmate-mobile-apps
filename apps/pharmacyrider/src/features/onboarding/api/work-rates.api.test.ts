import { createWorkRatesApi } from './work-rates.api';

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createWorkRatesApi', () => {
  it('reads the three rupee amounts', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, { perOrderRupees: 25, perKmRupees: 6, dailyBonusRupees: null }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createWorkRatesApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.read('token')).resolves.toEqual({
      perOrderRupees: 25,
      perKmRupees: 6,
      dailyBonusRupees: null,
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/rider/work-rates',
    );
  });

  it('rejects a refused or unusable response', async () => {
    const refused = jest.fn(async () => json(400, { title: 'Bad request', detail: 'Not allowed' }));
    const api = createWorkRatesApi('http://127.0.0.1:8080', refused as unknown as typeof fetch);
    await expect(api.read('token')).rejects.toMatchObject({ detail: 'Not allowed' });
    const invalid = createWorkRatesApi(
      'http://127.0.0.1:8080',
      jest.fn(async () => json(200, { perOrderRupees: '25' })) as unknown as typeof fetch,
    );
    await expect(invalid.read('token')).rejects.toThrow('Work rates were not accepted');
  });
});
