import { ApiError, errorDetail, problemDetail, responseData } from './problem';
import { presentedAccessToken, renewedToken } from './session-bridge';

export type JsonMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type JsonRequest = {
  path: string;
  method?: JsonMethod;
  body?: unknown;
  token?: string;
  requestId: string;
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
  const method = request.method ?? 'POST';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Request-Id': request.requestId,
  };
  if (method !== 'GET') headers['Content-Type'] = 'application/json';
  if (request.token) headers.Authorization = `Bearer ${request.token}`;
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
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
  method?: 'POST' | 'PUT';
};

export type RawRequest = {
  path: string;
  body: Uint8Array;
  contentType: string;
  token: string;
  requestId: string;
  method?: 'POST' | 'PUT';
};

export async function requestForm(
  baseUrl: string,
  request: FormRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  return withSession(request.token, (token) =>
    requestFormOnce(baseUrl, { ...request, token: token ?? request.token }, fetchImpl),
  );
}

/** Posts bytes the caller already encoded. Used for the parcel photo, whose file URI uploads empty on iOS. */
export async function requestRaw(
  baseUrl: string,
  request: RawRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  return withSession(request.token, (token) =>
    requestRawOnce(baseUrl, { ...request, token: token ?? request.token }, fetchImpl),
  );
}

async function requestFormOnce(
  baseUrl: string,
  request: FormRequest,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  let response: Response;
  try {
    response = await fetchImpl(`${root}${request.path}`, {
      method: request.method ?? 'PUT',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${request.token}`,
        'X-Request-Id': request.requestId,
      },
      body: request.body,
    });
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

async function requestRawOnce(
  baseUrl: string,
  request: RawRequest,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  let response: Response;
  try {
    response = await fetchImpl(`${root}${request.path}`, {
      method: request.method ?? 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${request.token}`,
        'Content-Type': request.contentType,
        'X-Request-Id': request.requestId,
      },
      // React Native reads a byte view here. The DOM BodyInit type does not list it.
      body: request.body as unknown as BodyInit,
    });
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
