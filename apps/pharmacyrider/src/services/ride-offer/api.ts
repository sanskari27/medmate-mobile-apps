import { requestJson } from '../api/client';
import { ApiError } from '../api/problem';
import { createRequestId } from '../network/request-id';
import { isRecord } from '../../utils/record';

const fallbackPollSeconds = 10;

export type RideOffer = {
  orderId: string;
  earnRupees: number;
  distanceMeters: number;
  durationSeconds: number;
  tripMeters: number;
  tripDurationSeconds: number;
  pickupCount: number;
  pharmacyName: string;
  pharmacyArea: string;
  dropArea: string;
  requiresPrescription: boolean;
  expiresAt: string;
  pharmacyLatitude: number | null;
  pharmacyLongitude: number | null;
  dropLatitude: number | null;
  dropLongitude: number | null;
  cashOnDelivery: boolean;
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
  const {
    orderId,
    earnRupees,
    distanceMeters,
    durationSeconds,
    tripMeters,
    tripDurationSeconds,
    pickupCount,
    pharmacyName,
    pharmacyArea,
    dropArea,
    requiresPrescription,
    expiresAt,
    pharmacyLatitude,
    pharmacyLongitude,
    dropLatitude,
    dropLongitude,
    cashOnDelivery,
  } = value;
  if (typeof orderId !== 'string' || !orderId) throw rejected();
  if (!whole(earnRupees) || !whole(distanceMeters) || !whole(durationSeconds)) throw rejected();
  if (!whole(tripMeters) || !whole(tripDurationSeconds) || !whole(pickupCount)) throw rejected();
  if (typeof pharmacyName !== 'string' || typeof pharmacyArea !== 'string') throw rejected();
  if (typeof dropArea !== 'string' || typeof requiresPrescription !== 'boolean') throw rejected();
  if (typeof expiresAt !== 'string' || !expiresAt) throw rejected();
  const latitude = coordinate(pharmacyLatitude, 90);
  const longitude = coordinate(pharmacyLongitude, 180);
  if ((latitude == null) !== (longitude == null)) throw rejected();
  const dropLat = coordinate(dropLatitude, 90);
  const dropLng = coordinate(dropLongitude, 180);
  if ((dropLat == null) !== (dropLng == null)) throw rejected();
  if (typeof cashOnDelivery !== 'boolean') throw rejected();
  return {
    orderId,
    earnRupees,
    distanceMeters,
    durationSeconds,
    tripMeters,
    tripDurationSeconds,
    pickupCount,
    pharmacyName,
    pharmacyArea,
    dropArea,
    requiresPrescription,
    expiresAt,
    pharmacyLatitude: latitude,
    pharmacyLongitude: longitude,
    dropLatitude: dropLat,
    dropLongitude: dropLng,
    cashOnDelivery,
  };
}

function rejected(): ApiError {
  return new ApiError(500, 'Unexpected response', 'Ride offer was not accepted');
}

function whole(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function coordinate(value: unknown, limit: number): number | null {
  if (value == null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -limit || value > limit) {
    throw rejected();
  }
  return value;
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
