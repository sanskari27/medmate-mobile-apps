import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { isRecord } from '../../../utils/record';
import { parseRequest, parseRequests } from '../schemas/request.schema';
import type { MedicineRequestDetail, MedicineRequestSummary } from '../types/request';

export type RequestApi = {
  list: (token: string) => Promise<MedicineRequestSummary[]>;
  read: (token: string, id: string) => Promise<MedicineRequestDetail>;
  create: (token: string, body: Record<string, unknown>) => Promise<MedicineRequestDetail>;
  cancel: (token: string, id: string) => Promise<MedicineRequestDetail>;
  addToCart: (token: string, id: string) => Promise<void>;
};

export function createRequestApi(baseUrl: string, fetchImpl?: typeof fetch): RequestApi {
  const send = (path: string, token: string, method: 'GET' | 'POST' = 'GET', body?: unknown) =>
    requestJson(baseUrl, { method, path, token, body, requestId: createRequestId() }, fetchImpl);

  return {
    async list(token) {
      return parseRequests(await send('/api/v1/customer/medicine-requests', token));
    },
    async read(token, id) {
      const payload = await send('/api/v1/customer/medicine-requests', token);
      if (!isRecord(payload) || !Array.isArray(payload.requests)) {
        throw new Error('Request could not be read');
      }
      const match = payload.requests.find((row) => isRecord(row) && row.id === id);
      if (match === undefined) throw new Error('Request could not be read');
      return parseRequest(match);
    },
    async create(token, body) {
      return parseRequest(await send('/api/v1/customer/medicine-requests', token, 'POST', body));
    },
    async cancel(token, id) {
      return parseRequest(
        await send(`/api/v1/customer/medicine-requests/${id}/cancel`, token, 'POST', {}),
      );
    },
    async addToCart(token, id) {
      await send(`/api/v1/customer/medicine-requests/${id}/cart`, token, 'POST');
    },
  };
}
