import { createAuthApi } from './auth.api';

function json(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createAuthApi', () => {
  it('sends a rider login code', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, { mode: 'otp' }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createAuthApi('http://127.0.0.1:8080/', fetchImpl);

    await expect(api.sendOtp('+919876543210')).resolves.toBe('otp');

    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/auth/otp/send');
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual({
      phone: '+919876543210',
      accountType: 'rider',
      purpose: 'login',
    });
    const headers = fetchImpl.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers['X-Request-Id']).toMatch(/^req-\d+-\d+$/);
    expect(headers.Authorization).toBeUndefined();
  });

  it('surfaces a refused send and a body that is not a mode', async () => {
    const denied = jest.fn(async () =>
      json(503, { title: 'OTP unavailable', detail: 'OTP could not be sent' }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createAuthApi('http://127.0.0.1:8080', denied);
    await expect(api.sendOtp('+919876543210')).rejects.toMatchObject({
      detail: 'OTP could not be sent',
    });

    const unexpected = jest.fn(async () =>
      json(200, { mode: 'email' }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const other = createAuthApi('http://127.0.0.1:8080', unexpected);
    await expect(other.sendOtp('+919876543210')).rejects.toThrow('Code could not be sent');
  });

  it('verifies a rider login code', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, {
        accessToken: 'access',
        refreshToken: 'refresh',
        expiresIn: 900,
        account: {
          id: 'account-1',
          accountType: 'rider',
          phone: '+919876543210',
          email: null,
          displayName: null,
          pharmacyId: null,
          pharmacyRole: null,
          verificationStatus: null,
          subtypes: [],
          permissions: [],
          pinSetupRequired: false,
          disabled: false,
        },
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createAuthApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.verifyOtp('+919876543210', '123456')).resolves.toMatchObject({
      accessToken: 'access',
      account: { accountType: 'rider' },
    });
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual({
      phone: '+919876543210',
      accountType: 'rider',
      purpose: 'login',
      code: '123456',
    });
  });

  it('refreshes a rider session', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, {
        accessToken: 'next',
        refreshToken: 'refresh-2',
        expiresIn: 900,
        account: {
          id: 'account-1',
          accountType: 'rider',
          phone: '+919876543210',
          email: null,
          displayName: null,
          pharmacyId: null,
          pharmacyRole: null,
          verificationStatus: null,
          subtypes: [],
          permissions: [],
          pinSetupRequired: false,
          disabled: false,
        },
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createAuthApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.refresh('refresh')).resolves.toMatchObject({ accessToken: 'next' });
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual({
      refreshToken: 'refresh',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/auth/refresh');
  });
});
