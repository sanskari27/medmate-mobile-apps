import { requestJson } from '../../../services/api/client';
import { ApiError } from '../../../services/api/problem';
import { createRequestId } from '../../../services/network/request-id';
import { isRecord } from '../../../utils/record';

export type ActiveRideStatus = 'RIDER_ASSIGNED' | 'RIDER_ON_THE_WAY';

export type ActiveRide = {
  orderId: string;
  status: ActiveRideStatus;
  pharmacyName: string;
  dropArea: string;
};

export type RiderOrdersApi = {
  active: (token: string) => Promise<ActiveRide | null>;
};

export function parseActiveRide(value: unknown): ActiveRide | null {
  if (!isRecord(value) || !Array.isArray(value.orders)) {
    throw new ApiError(500, 'Unexpected response', 'Orders were not accepted');
  }
  for (const row of value.orders) {
    const ride = readRide(row);
    if (ride) return ride;
  }
  return null;
}

function readRide(value: unknown): ActiveRide | null {
  if (!isRecord(value)) return null;
  const { id, status } = value;
  if (typeof id !== 'string' || !id) return null;
  if (status !== 'RIDER_ASSIGNED' && status !== 'RIDER_ON_THE_WAY') return null;
  return {
    orderId: id,
    status,
    pharmacyName: pharmacyName(value.pharmacies),
    dropArea: dropArea(value.address),
  };
}

function pharmacyName(value: unknown): string {
  if (!Array.isArray(value)) return '';
  for (const row of value) {
    if (!isRecord(row) || typeof row.name !== 'string') continue;
    const name = row.name.trim();
    if (name) return name;
  }
  return '';
}

function dropArea(value: unknown): string {
  if (!isRecord(value) || typeof value.city !== 'string') return '';
  return value.city.trim();
}

export function createRiderOrdersApi(baseUrl: string, fetchImpl?: typeof fetch): RiderOrdersApi {
  return {
    async active(token) {
      return parseActiveRide(
        await requestJson(
          baseUrl,
          {
            path: '/api/v1/rider/orders',
            method: 'GET',
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
  };
}
