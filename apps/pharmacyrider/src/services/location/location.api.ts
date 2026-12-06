import { requestJson } from '../api/client';
import { createRequestId } from '../network/request-id';
import { isRecord } from '../../utils/record';
import type { RiderLocationBody } from './rider-fix';

const fallbackPingSeconds = 10;

export type LocationApi = {
  post: (token: string, body: RiderLocationBody) => Promise<number>;
};

export function parseNextPingSeconds(value: unknown): number {
  if (!isRecord(value) || typeof value.nextPingSeconds !== 'number') return fallbackPingSeconds;
  if (!Number.isFinite(value.nextPingSeconds) || value.nextPingSeconds < 1)
    return fallbackPingSeconds;
  return value.nextPingSeconds;
}

export function createLocationApi(baseUrl: string, fetchImpl?: typeof fetch): LocationApi {
  return {
    async post(token, body) {
      return parseNextPingSeconds(
        await requestJson(
          baseUrl,
          {
            path: '/api/v1/rider/location',
            method: 'POST',
            body,
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
  };
}
