import { requestBytes, requestForm, requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseUpload, parseUploads } from '../schemas/prescription.schema';
import type { PickedFile, UploadDetail, UploadSummary } from '../types/prescription';

export type PrescriptionApi = {
  list: (token: string) => Promise<UploadSummary[]>;
  read: (token: string, id: string) => Promise<UploadDetail>;
  upload: (
    token: string,
    files: PickedFile | readonly PickedFile[],
    memberId?: string | null,
  ) => Promise<UploadDetail>;
  file: (
    token: string,
    id: string,
    page?: number,
  ) => Promise<{ body: ArrayBuffer; contentType: string }>;
  addToCart: (token: string, id: string) => Promise<void>;
};

export function createPrescriptionApi(baseUrl: string, fetchImpl?: typeof fetch): PrescriptionApi {
  return {
    async list(token) {
      return parseUploads(
        await requestJson(
          baseUrl,
          {
            method: 'GET',
            path: '/api/v1/customer/prescription-uploads',
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
    async read(token, id) {
      return parseUpload(
        await requestJson(
          baseUrl,
          {
            method: 'GET',
            path: `/api/v1/customer/prescription-uploads/${id}`,
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
    async upload(token, files, memberId) {
      const body = new FormData();
      const list = Array.isArray(files) ? files : [files];
      for (const file of list) {
        body.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
      }
      if (memberId) body.append('memberId', memberId);
      return parseUpload(
        await requestForm(
          baseUrl,
          {
            path: '/api/v1/customer/prescription-uploads',
            body,
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
    async file(token, id, page = 0) {
      const suffix = page === 0 ? '' : `/${page}`;
      return requestBytes(
        baseUrl,
        {
          path: `/api/v1/customer/prescription-uploads/${id}/file${suffix}`,
          token,
          requestId: createRequestId(),
        },
        fetchImpl,
      );
    },
    async addToCart(token, id) {
      await requestJson(
        baseUrl,
        {
          method: 'POST',
          path: `/api/v1/customer/prescription-uploads/${id}/cart`,
          token,
          requestId: createRequestId(),
        },
        fetchImpl,
      );
    },
  };
}
