import { requestJson } from '../../../services/api/client';
import { ApiError } from '../../../services/api/problem';
import { createRequestId } from '../../../services/network/request-id';
import { isRecord } from '../../../utils/record';

export type Presence = {
  online: boolean;
  /** Epoch milliseconds when the server recorded this duty, when it sends one. */
  onlineSince: number | null;
};

export type PresenceApi = {
  setOnline: (token: string, online: boolean) => Promise<Presence>;
};

export function parsePresence(value: unknown): Presence {
  if (!isRecord(value) || typeof value.online !== 'boolean') {
    throw new ApiError(500, 'Unexpected response', 'Presence was not accepted');
  }
  return { online: value.online, onlineSince: readOnlineSince(value.onlineSince) };
}

function readOnlineSince(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

export function createPresenceApi(baseUrl: string, fetchImpl?: typeof fetch): PresenceApi {
  return {
    async setOnline(token, online) {
      return parsePresence(
        await requestJson(
          baseUrl,
          {
            path: '/api/v1/rider/presence',
            method: 'POST',
            body: { online },
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
  };
}
