import { requestJson } from '../api/client';
import { ApiError } from '../api/problem';
import { createRequestId } from '../network/request-id';
import { secureActiveOrder, type ActiveOrderStore } from '../storage/active-order';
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
  const { orderId, earnRupees, expiresAt } = value;
  if (typeof orderId !== 'string' || !orderId) throw rejected();
  if (!whole(earnRupees)) throw rejected();
  if (typeof expiresAt !== 'string' || !expiresAt) throw rejected();
  const distanceKm = value.distanceKm;
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm < 0) {
    throw rejected();
  }
  return {
    orderId,
    earnRupees,
    distanceMeters: Math.round(distanceKm * 1000),
    durationSeconds: 0,
    tripMeters: 0,
    tripDurationSeconds: 0,
    pickupCount: 0,
    pharmacyName: '',
    pharmacyArea: '',
    dropArea: '',
    requiresPrescription: false,
    expiresAt,
    pharmacyLatitude: null,
    pharmacyLongitude: null,
    dropLatitude: null,
    dropLongitude: null,
    cashOnDelivery: false,
  };
}

export function hydrateRideOffer(offer: RideOffer, order: unknown): RideOffer {
  if (!isRecord(order)) throw rejected();
  const pharmacy = Array.isArray(order.pharmacies) ? order.pharmacies[0] : null;
  const address = isRecord(order.address) ? order.address : null;
  const lines = Array.isArray(order.lines) ? order.lines : [];
  let requiresPrescription = false;
  for (const line of lines) {
    if (isRecord(line) && line.requiresPrescription === true) requiresPrescription = true;
  }
  const pharmacyName =
    isRecord(pharmacy) && typeof pharmacy.name === 'string' ? pharmacy.name.trim() : '';
  const pharmacyArea =
    isRecord(pharmacy) && typeof pharmacy.city === 'string' ? pharmacy.city.trim() : '';
  const dropArea = address && typeof address.city === 'string' ? address.city.trim() : '';
  const pharmacyLatitude = isRecord(pharmacy) ? coordinate(pharmacy.latitude, 90) : null;
  const pharmacyLongitude = isRecord(pharmacy) ? coordinate(pharmacy.longitude, 180) : null;
  const dropLatitude = address ? coordinate(address.latitude, 90) : null;
  const dropLongitude = address ? coordinate(address.longitude, 180) : null;
  return {
    ...offer,
    pickupCount: Array.isArray(order.pharmacies) ? order.pharmacies.length : 0,
    pharmacyName,
    pharmacyArea,
    dropArea,
    requiresPrescription,
    pharmacyLatitude:
      pharmacyLatitude == null || pharmacyLongitude == null ? null : pharmacyLatitude,
    pharmacyLongitude:
      pharmacyLatitude == null || pharmacyLongitude == null ? null : pharmacyLongitude,
    dropLatitude: dropLatitude == null || dropLongitude == null ? null : dropLatitude,
    dropLongitude: dropLatitude == null || dropLongitude == null ? null : dropLongitude,
    cashOnDelivery: order.paymentMethod === 'COD',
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

export function createRideOfferApi(
  baseUrl: string,
  fetchImpl?: typeof fetch,
  orders: ActiveOrderStore = secureActiveOrder,
): RideOfferApi {
  async function post(token: string, path: string): Promise<unknown> {
    return requestJson(
      baseUrl,
      { path, method: 'POST', token, requestId: createRequestId() },
      fetchImpl,
    );
  }

  async function poll(token: string): Promise<RideOfferPoll> {
    const parsed = parseRideOfferPoll(await post(token, '/api/v1/rider/ride-offer/poll'));
    if (parsed.offer === null) return parsed;
    const order = await requestJson(
      baseUrl,
      {
        path: `/api/v1/rider/orders/${encodeURIComponent(parsed.offer.orderId)}`,
        method: 'GET',
        token,
        requestId: createRequestId(),
      },
      fetchImpl,
    );
    return { ...parsed, offer: hydrateRideOffer(parsed.offer, order) };
  }

  return {
    poll,
    async approve(token, orderId) {
      await post(token, `/api/v1/rider/ride-offer/${encodeURIComponent(orderId)}/approve`);
      await orders.write(orderId);
    },
    async deny(token, orderId) {
      await post(token, `/api/v1/rider/ride-offer/${encodeURIComponent(orderId)}/deny`);
      return poll(token);
    },
  };
}
