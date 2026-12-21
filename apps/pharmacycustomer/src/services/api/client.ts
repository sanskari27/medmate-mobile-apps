import { ApiError, errorDetail, problemDetail, responseData } from './problem';
import { presentedAccessToken, renewedToken } from './session-bridge';

export type JsonMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type JsonRequest = {
  path: string;
  method?: JsonMethod;
  body?: unknown;
  token?: string;
  requestId: string;
  empty?: boolean;
  headers?: Record<string, string>;
};

export async function requestJson(
  baseUrl: string,
  request: JsonRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  return withSession(request.token, (token) =>
    requestJsonOnce(baseUrl, { ...request, token }, fetchImpl),
  );
}

async function requestJsonOnce(
  baseUrl: string,
  request: JsonRequest,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Request-Id': request.requestId,
  };
  if (request.token) headers.Authorization = `Bearer ${request.token}`;
  if (request.headers) Object.assign(headers, request.headers);

  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const method = request.method ?? 'POST';
  let response: Response;
  try {
    response = await fetchImpl(`${root}${request.path}`, {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(request.body),
    });
  } catch (error) {
    throw new ApiError(0, 'Network', errorDetail(error));
  }

  const payload = await readJson(response);
  if (request.empty) {
    if (response.status === 204 || response.ok) return undefined;
    const problem = problemDetail(payload, response.status);
    throw new ApiError(response.status, problem.title, problem.detail);
  }
  if (!response.ok) {
    const problem = problemDetail(payload, response.status);
    throw new ApiError(response.status, problem.title, problem.detail);
  }
  return responseData(payload);
}

export type FormRequest = {
  path: string;
  body: FormData;
  token: string;
  requestId: string;
};

export async function requestForm(
  baseUrl: string,
  request: FormRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  return withSession(request.token, (token) =>
    readResponse(
      baseUrl,
      request.path,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token ?? ''}`,
          'X-Request-Id': request.requestId,
        },
        body: request.body,
      },
      fetchImpl,
    ),
  );
}

export type ByteBody = {
  body: ArrayBuffer;
  contentType: string;
};

export async function requestBytes(
  baseUrl: string,
  request: { path: string; token: string; requestId: string },
  fetchImpl: typeof fetch = fetch,
): Promise<ByteBody> {
  return withSession(request.token, (token) =>
    requestBytesOnce(baseUrl, { ...request, token: token ?? '' }, fetchImpl),
  );
}

async function requestBytesOnce(
  baseUrl: string,
  request: { path: string; token: string; requestId: string },
  fetchImpl: typeof fetch,
): Promise<ByteBody> {
  const headers: Record<string, string> = {
    Accept: '*/*',
    Authorization: `Bearer ${request.token}`,
    'X-Request-Id': request.requestId,
  };
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  let response: Response;
  try {
    response = await fetchImpl(`${root}${request.path}`, { method: 'GET', headers });
  } catch (error) {
    throw new ApiError(0, 'Network', errorDetail(error));
  }
  if (!response.ok) {
    const payload = await readJson(response);
    const problem = problemDetail(payload, response.status);
    throw new ApiError(response.status, problem.title, problem.detail);
  }
  const raw = response.headers.get('content-type') ?? 'application/octet-stream';
  const head = raw.split(';')[0].trim();
  return {
    body: await response.arrayBuffer(),
    contentType: head.length === 0 ? 'application/octet-stream' : head,
  };
}

async function readResponse(
  baseUrl: string,
  path: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  let response: Response;
  try {
    response = await fetchImpl(`${root}${path}`, init);
  } catch (error) {
    throw new ApiError(0, 'Network', errorDetail(error));
  }
  const payload = await readJson(response);
  if (!response.ok) {
    const problem = problemDetail(payload, response.status);
    throw new ApiError(response.status, problem.title, problem.detail);
  }
  return responseData(payload);
}

async function withSession<T>(
  token: string | undefined,
  run: (token: string | undefined) => Promise<T>,
): Promise<T> {
  try {
    return await run(presentedAccessToken(token));
  } catch (error) {
    const next = await renewedToken(token, error);
    if (!next) throw error;
    return run(next);
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
