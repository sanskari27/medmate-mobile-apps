import { sessionFixture } from '../../../test/session-fixture';
import { ApiError, errorDetail, problemDetail } from './problem';
import { requestBytes, requestForm, requestJson } from './client';
import {
  installRefresh,
  publishSession,
  resetSessionBridge,
  setSessionAcceptor,
} from './session-bridge';

function asFetch(
  impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): jest.MockedFunction<typeof fetch> {
  return jest.fn(impl) as jest.MockedFunction<typeof fetch>;
}

function response(status: number, text: string): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
  } as Response;
}

describe('problem details', () => {
  it('reads a problem body and falls back when the body is not one', () => {
    expect(problemDetail({ title: 'Unauthorized', detail: 'Code was not accepted' }, 401)).toEqual({
      title: 'Unauthorized',
      detail: 'Code was not accepted',
    });
    expect(problemDetail({ detail: 'Code was not accepted', title: '' }, 401).title).toBe(
      'Request failed',
    );
    expect(problemDetail({ detail: 'Code was not accepted', title: 1 }, 401).title).toBe(
      'Request failed',
    );
    expect(problemDetail({ detail: '' }, 400)).toEqual({
      title: 'Request failed',
      detail: 'Request failed (400)',
    });
    expect(problemDetail({ detail: 12 }, 400).detail).toBe('Request failed (400)');
    expect(problemDetail(null, 500).detail).toBe('Request failed (500)');
    expect(problemDetail(['nope'], 500).detail).toBe('Request failed (500)');
    expect(
      problemDetail({ success: false, message: 'Card and UPI need a reference number.' }, 400),
    ).toEqual({
      title: 'Request failed',
      detail: 'Card and UPI need a reference number.',
    });
  });

  it('describes thrown values', () => {
    expect(errorDetail(new ApiError(401, 'Unauthorized', 'Code was not accepted'))).toBe(
      'Code was not accepted',
    );
    expect(errorDetail(new Error('offline'))).toBe('offline');
    expect(errorDetail(new Error(''))).toBe('Something went wrong');
    expect(errorDetail('offline')).toBe('Something went wrong');
  });
});

describe('requestJson', () => {
  it('posts JSON and returns the body', async () => {
    const fetchImpl = asFetch(async () => response(200, JSON.stringify({ ok: true })));
    await expect(
      requestJson(
        'http://127.0.0.1:8080/',
        {
          path: '/auth/refresh',
          body: { refreshToken: 'refresh' },
          requestId: 'req-1',
          token: 'access',
        },
        fetchImpl,
      ),
    ).resolves.toEqual({ ok: true });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/auth/refresh');
    expect(fetchImpl.mock.calls[0]?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer access',
      'X-Request-Id': 'req-1',
    });
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST');
  });

  it('reads with GET and updates with PATCH', async () => {
    const fetchImpl = asFetch(async () => response(200, JSON.stringify({ ok: true })));
    await requestJson(
      'http://127.0.0.1:8080',
      { method: 'GET', path: '/api/v1/customer/addresses', requestId: 'req-get', token: 'access' },
      fetchImpl,
    );
    await requestJson(
      'http://127.0.0.1:8080',
      {
        method: 'PATCH',
        path: '/api/v1/customer/addresses/1',
        body: { city: 'Bengaluru' },
        requestId: 'req-patch',
        token: 'access',
      },
      fetchImpl,
    );
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');
    expect(fetchImpl.mock.calls[0]?.[1]?.body).toBeUndefined();
    expect(fetchImpl.mock.calls[1]?.[1]?.method).toBe('PATCH');
    expect(fetchImpl.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ city: 'Bengaluru' }));
  });

  it('accepts an origin without a trailing slash and an empty success body', async () => {
    const fetchImpl = asFetch(async () => response(204, ''));
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        {
          path: '/auth/sign-out',
          body: { refreshToken: 'refresh' },
          requestId: 'req-2',
          empty: true,
        },
        fetchImpl,
      ),
    ).resolves.toBeUndefined();
    const ok = asFetch(async () =>
      response(200, JSON.stringify({ success: true, data: null, message: null })),
    );
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        {
          path: '/auth/sign-out',
          body: { refreshToken: 'refresh' },
          requestId: 'req-2b',
          empty: true,
          headers: { 'Idempotency-Key': 'once' },
        },
        ok,
      ),
    ).resolves.toBeUndefined();
    expect(ok.mock.calls[0]?.[1]?.headers).toMatchObject({ 'Idempotency-Key': 'once' });
  });

  it('throws the problem detail for a failed call', async () => {
    const fetchImpl = asFetch(async () =>
      response(401, JSON.stringify({ detail: 'Code was not accepted' })),
    );
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        { path: '/auth/otp/verify', body: {}, requestId: 'req-3' },
        fetchImpl,
      ),
    ).rejects.toMatchObject({ status: 401, detail: 'Code was not accepted' });
  });

  it('throws when an empty response is not 204', async () => {
    const fetchImpl = asFetch(async () => response(401, 'not-json'));
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        { path: '/auth/sign-out', body: {}, requestId: 'req-4', empty: true },
        fetchImpl,
      ),
    ).rejects.toMatchObject({ detail: 'Request failed (401)' });
  });

  it('uses the global fetch when a caller does not pass one', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async () =>
      response(200, JSON.stringify({ ok: true })),
    ) as typeof fetch;
    await expect(
      requestJson('http://127.0.0.1:8080', { path: '/health', body: {}, requestId: 'req-0' }),
    ).resolves.toEqual({ ok: true });
    globalThis.fetch = jest.fn(async () =>
      response(200, JSON.stringify({ success: true, data: { id: 'ord-1' }, message: null })),
    ) as typeof fetch;
    await expect(
      requestJson('http://127.0.0.1:8080', { path: '/orders', requestId: 'req-env' }),
    ).resolves.toEqual({ id: 'ord-1' });
    globalThis.fetch = original;
  });

  it('wraps a network failure', async () => {
    const fetchImpl = asFetch(async () => {
      throw new Error('offline');
    });
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        { path: '/auth/otp/send', body: {}, requestId: 'req-5' },
        fetchImpl,
      ),
    ).rejects.toMatchObject({ status: 0, detail: 'offline' });

    const thrown = asFetch(async () => {
      throw 'offline';
    });
    await expect(
      requestJson(
        'http://127.0.0.1:8080',
        { path: '/auth/otp/send', body: {}, requestId: 'req-6' },
        thrown,
      ),
    ).rejects.toMatchObject({ detail: 'Something went wrong' });
  });
});

describe('multipart and file reads', () => {
  it('posts form data without a json content type', async () => {
    const fetchImpl = asFetch(async () => response(201, JSON.stringify({ id: 'up' })));
    const body = new FormData();
    await expect(
      requestForm(
        'http://127.0.0.1:8080/',
        {
          path: '/api/v1/customer/prescription-uploads',
          body,
          token: 'access',
          requestId: 'req-form',
        },
        fetchImpl,
      ),
    ).resolves.toEqual({ id: 'up' });
    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(body);
    expect((init?.headers as Record<string, string>)['Content-Type']).toBeUndefined();
    await expect(
      requestForm(
        'http://127.0.0.1:8080/',
        {
          path: '/api/v1/customer/prescription-uploads',
          body,
          token: undefined as unknown as string,
          requestId: 'req-form-anon',
        },
        fetchImpl,
      ),
    ).resolves.toEqual({ id: 'up' });
    expect((fetchImpl.mock.calls[1]?.[1]?.headers as Record<string, string>).Authorization).toBe(
      'Bearer ',
    );
  });

  it('reads file bytes and a problem response', async () => {
    const ok = asFetch(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: {
            get: (name: string) =>
              name === 'content-type' ? 'application/pdf; charset=binary' : null,
          },
          arrayBuffer: async () => new Uint8Array([1, 2]).buffer,
          text: async () => '',
        }) as unknown as Response,
    );
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: 'access', requestId: 'req-file' },
        ok,
      ),
    ).resolves.toBeDefined();
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: undefined as unknown as string, requestId: 'req-file-anon' },
        ok,
      ),
    ).resolves.toMatchObject({ contentType: 'application/pdf' });

    const blank = asFetch(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: { get: () => ';' },
          arrayBuffer: async () => new ArrayBuffer(0),
          text: async () => '',
        }) as unknown as Response,
    );
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: 'access', requestId: 'req-blank' },
        blank,
      ),
    ).resolves.toMatchObject({ contentType: 'application/octet-stream' });

    const missing = asFetch(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: { get: () => null },
          arrayBuffer: async () => new ArrayBuffer(0),
          text: async () => '',
        }) as unknown as Response,
    );
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: 'access', requestId: 'req-miss' },
        missing,
      ),
    ).resolves.toMatchObject({ contentType: 'application/octet-stream' });

    const failed = asFetch(async () => response(404, JSON.stringify({ detail: 'Missing' })));
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: 'access', requestId: 'req-missed' },
        failed,
      ),
    ).rejects.toMatchObject({ detail: 'Missing' });

    const offline = asFetch(async () => {
      throw new Error('offline');
    });
    await expect(
      requestBytes(
        'http://127.0.0.1:8080',
        { path: '/file', token: 'access', requestId: 'req-off' },
        offline,
      ),
    ).rejects.toMatchObject({ status: 0 });

    const badForm = asFetch(async () => response(400, JSON.stringify({ detail: 'Too large' })));
    await expect(
      requestForm(
        'http://127.0.0.1:8080',
        { path: '/upload', body: new FormData(), token: 'access', requestId: 'req-bad' },
        badForm,
      ),
    ).rejects.toMatchObject({ detail: 'Too large' });

    const down = asFetch(async () => {
      throw 'down';
    });
    await expect(
      requestForm(
        'http://127.0.0.1:8080',
        { path: '/upload', body: new FormData(), token: 'access', requestId: 'req-down' },
        down,
      ),
    ).rejects.toMatchObject({ detail: 'Something went wrong' });

    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async () =>
      response(200, JSON.stringify({ ok: true })),
    ) as typeof fetch;
    await expect(
      requestForm('http://127.0.0.1:8080', {
        path: '/upload',
        body: new FormData(),
        token: 'access',
        requestId: 'req-default',
      }),
    ).resolves.toEqual({ ok: true });
    globalThis.fetch = jest.fn(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: { get: () => 'image/jpeg' },
          arrayBuffer: async () => new ArrayBuffer(0),
          text: async () => '',
        }) as unknown as Response,
    ) as typeof fetch;
    await expect(
      requestBytes('http://127.0.0.1:8080', {
        path: '/file',
        token: 'access',
        requestId: 'req-default-file',
      }),
    ).resolves.toMatchObject({ contentType: 'image/jpeg' });
    globalThis.fetch = jest.fn(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: { get: () => 'image/png' },
          arrayBuffer: async () => new ArrayBuffer(0),
          text: async () => '',
        }) as unknown as Response,
    ) as typeof fetch;
    await expect(
      requestBytes('http://127.0.0.1:8080/', {
        path: '/file',
        token: 'access',
        requestId: 'req-slash',
      }),
    ).resolves.toMatchObject({ contentType: 'image/png' });
    globalThis.fetch = original;
  });
});

describe('expired access token', () => {
  afterEach(() => {
    resetSessionBridge();
  });

  it('refreshes once and retries the call with the new access token', async () => {
    publishSession(sessionFixture('access'));
    const next = sessionFixture('next');
    next.refreshToken = 'refresh-2';
    const refresh = jest.fn(async () => next);
    installRefresh(refresh);
    const accepted: Array<string | null> = [];
    setSessionAcceptor((session) => {
      accepted.push(session ? session.accessToken : null);
    });
    const fetchImpl = asFetch(async (_input, init) => {
      const headers = init?.headers as Record<string, string>;
      if (headers.Authorization === 'Bearer access') {
        return response(
          401,
          JSON.stringify({ title: 'Unauthorized', detail: 'Session was not accepted' }),
        );
      }
      return response(200, JSON.stringify({ ok: true }));
    });

    const first = requestJson(
      'http://127.0.0.1:8080',
      { method: 'GET', path: '/api/v1/customer/profile', token: 'access', requestId: 'req-a' },
      fetchImpl,
    );
    const second = requestJson(
      'http://127.0.0.1:8080',
      { method: 'GET', path: '/api/v1/customer/wallet', token: 'access', requestId: 'req-b' },
      fetchImpl,
    );
    await expect(Promise.all([first, second])).resolves.toEqual([{ ok: true }, { ok: true }]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith('refresh');
    const refreshCall = fetchImpl.mock.calls.find((call) =>
      String(call[0]).endsWith('/auth/refresh'),
    );
    expect(refreshCall).toBeUndefined();
    const sent = fetchImpl.mock.calls.map(
      (call) => (call[1]?.headers as Record<string, string>).Authorization,
    );
    expect(sent).toContain('Bearer next');
    expect(accepted).toEqual(['next', 'next']);
  });
});
