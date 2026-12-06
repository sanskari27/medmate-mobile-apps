import { requestJson } from '../api/client';
import { ApiError } from '../api/problem';
import { createRequestId } from '../network/request-id';
import { isRecord } from '../../utils/record';

const fallbackPollSeconds = 10;

export type RideOffer = {
  orderId: string;
  distanceMeters: number;
  durationSeconds: number;
  expiresAt: string;
};

export type RideOfferPoll = {
  pollAfterSeconds: number;
  offer: RideOffer | null;
};

export type RideOfferApi = {
  poll: (token: string) => Promise<RideOfferPoll>;
  approve: (token: string, orderId: string) => Promise<void>;
  deny: (token: string, orderId: string) => Promise<RideOfferPoll>;
};

export function parseRideOfferPoll(value: unknown): RideOfferPoll {
  if (!isRecord(value)) throw rejected();
  return { pollAfterSeconds: readSeconds(value.pollAfterSeconds), offer: parseOffer(value.offer) };
}

function parseOffer(value: unknown): RideOffer | null {
  if (value == null) return null;
  if (!isRecord(value)) throw rejected();
  const { orderId, distanceMeters, durationSeconds, expiresAt } = value;
  if (typeof orderId !== 'string' || !orderId) throw rejected();
  if (!count(distanceMeters) || !count(durationSeconds)) throw rejected();
  if (typeof expiresAt !== 'string' || !expiresAt) throw rejected();
  return { orderId, distanceMeters, durationSeconds, expiresAt };
}

function rejected(): ApiError {
  return new ApiError(500, 'Unexpected response', 'Ride offer was not accepted');
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function readSeconds(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return fallbackPollSeconds;
  return value;
}

export function createRideOfferApi(baseUrl: string, fetchImpl?: typeof fetch): RideOfferApi {
  async function post(token: string, path: string): Promise<unknown> {
    return requestJson(
      baseUrl,
      { path, method: 'POST', token, requestId: createRequestId() },
      fetchImpl,
    );
  }

  return {
    async poll(token) {
      return parseRideOfferPoll(await post(token, '/api/v1/rider/ride-offer/poll'));
    },
    async approve(token, orderId) {
      await post(token, `/api/v1/rider/ride-offer/${encodeURIComponent(orderId)}/approve`);
    },
    async deny(token, orderId) {
      return parseRideOfferPoll(
        await post(token, `/api/v1/rider/ride-offer/${encodeURIComponent(orderId)}/deny`),
      );
    },
  };
}
