import { requestForm, requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseCase, parseCasePage, parseMessage } from '../schemas/support.schema';
import type {
  NewSupportCase,
  SupportCase,
  SupportMessage,
  SupportPage,
  SupportPhoto,
} from '../types/support';

export type SupportApi = {
  list: (token: string) => Promise<SupportPage>;
  read: (token: string, id: string) => Promise<SupportCase>;
  create: (token: string, body: NewSupportCase) => Promise<SupportCase>;
  send: (token: string, id: string, text: string, photo?: SupportPhoto) => Promise<SupportMessage>;
  resolve: (token: string, id: string) => Promise<SupportCase>;
};

export function createSupportApi(baseUrl: string, fetchImpl?: typeof fetch): SupportApi {
  const send = (path: string, token: string, method: 'GET' | 'POST' = 'GET', body?: unknown) =>
    requestJson(baseUrl, { method, path, token, body, requestId: createRequestId() }, fetchImpl);

  return {
    async list(token) {
      return parseCasePage(await send('/support/cases?page=1&size=25', token));
    },
    async read(token, id) {
      return parseCase(await send(`/support/cases/${id}`, token));
    },
    async create(token, body) {
      return parseCase(await send('/support/cases', token, 'POST', body));
    },
    async send(token, id, text, photo) {
      if (!photo) {
        return parseMessage(await send(`/support/cases/${id}/messages`, token, 'POST', { text }));
      }
      const form = new FormData();
      form.append('text', text);
      form.append('image', {
        uri: photo.uri,
        name: photo.name,
        type: photo.type,
      } as unknown as Blob);
      return parseMessage(
        await requestForm(
          baseUrl,
          {
            path: `/support/cases/${id}/messages`,
            body: form,
            token,
            requestId: createRequestId(),
            method: 'POST',
          },
          fetchImpl,
        ),
      );
    },
    async resolve(token, id) {
      return parseCase(await send(`/support/cases/${id}/resolve`, token, 'POST', {}));
    },
  };
}
