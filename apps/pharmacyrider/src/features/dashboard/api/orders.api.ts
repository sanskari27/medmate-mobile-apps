import { requestJson, requestRaw } from '../../../services/api/client';
import { ApiError } from '../../../services/api/problem';
import { createRequestId } from '../../../services/network/request-id';
import { secureActiveOrder, type ActiveOrderStore } from '../../../services/storage/active-order';
import { isRecord } from '../../../utils/record';
import {
  parseDoorstepPayment,
  type DoorstepPayment,
} from '../screens/OrderTrackingScreen/collection';
import type { DeliveryReceiver } from '../screens/OrderTrackingScreen/handover';
import { parsePharmacyTrip, type PharmacyTrip } from '../screens/OrderTrackingScreen/trip';

export type ActiveRideStatus =
  'RIDER_ASSIGNED' | 'RIDER_ARRIVED_PHARMACY' | 'RIDER_ON_THE_WAY' | 'RIDER_ARRIVED_CUSTOMER';

export type ActiveRide = {
  orderId: string;
  status: ActiveRideStatus;
  pharmacyName: string;
  dropArea: string;
};

export type RiderOrdersApi = {
  active: (token: string) => Promise<ActiveRide | null>;
  read: (token: string, orderId: string) => Promise<PharmacyTrip>;
  arrive: (token: string, orderId: string) => Promise<PharmacyTrip>;
  onTheWay: (token: string, orderId: string) => Promise<PharmacyTrip>;
  arriveCustomer: (token: string, orderId: string) => Promise<PharmacyTrip>;
  verifyOtp: (token: string, orderId: string, otp: string) => Promise<void>;
  collect: (token: string, orderId: string) => Promise<DoorstepPayment>;
  deliver: (
    token: string,
    orderId: string,
    otp: string,
    handover: DeliveryReceiver,
  ) => Promise<PharmacyTrip>;
  parcelPhoto: (token: string, orderId: string, base64: string) => Promise<void>;
};

export function parseActiveRide(value: unknown): ActiveRide | null {
  if (isRecord(value) && Array.isArray(value.orders)) {
    for (const row of value.orders) {
      const ride = readRide(row);
      if (ride) return ride;
    }
    return null;
  }
  const ride = readRide(value);
  if (ride) return ride;
  if (isRecord(value) && typeof value.id === 'string' && value.id) return null;
  throw new ApiError(500, 'Unexpected response', 'Orders were not accepted');
}

function readRide(value: unknown): ActiveRide | null {
  if (!isRecord(value)) return null;
  const { id, status } = value;
  if (typeof id !== 'string' || !id) return null;
  if (
    status !== 'RIDER_ASSIGNED' &&
    status !== 'RIDER_ARRIVED_PHARMACY' &&
    status !== 'RIDER_ON_THE_WAY' &&
    status !== 'RIDER_ARRIVED_CUSTOMER'
  ) {
    return null;
  }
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

export function createRiderOrdersApi(
  baseUrl: string,
  fetchImpl?: typeof fetch,
  orders: ActiveOrderStore = secureActiveOrder,
): RiderOrdersApi {
  async function order(token: string, method: 'GET' | 'POST', path: string) {
    return parsePharmacyTrip(
      await requestJson(baseUrl, { path, method, token, requestId: createRequestId() }, fetchImpl),
    );
  }

  return {
    async active(token) {
      const orderId = await orders.read();
      if (orderId === null) return null;
      try {
        const ride = parseActiveRide(
          await requestJson(
            baseUrl,
            {
              path: `/api/v1/rider/orders/${encodeURIComponent(orderId)}`,
              method: 'GET',
              token,
              requestId: createRequestId(),
            },
            fetchImpl,
          ),
        );
        if (ride === null) await orders.clear();
        return ride;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          await orders.clear();
          return null;
        }
        throw error;
      }
    },
    read(token, orderId) {
      return order(token, 'GET', `/api/v1/rider/orders/${encodeURIComponent(orderId)}`);
    },
    arrive(token, orderId) {
      return order(token, 'POST', `/api/v1/rider/orders/${encodeURIComponent(orderId)}/arrived`);
    },
    onTheWay(token, orderId) {
      return order(token, 'POST', `/api/v1/rider/orders/${encodeURIComponent(orderId)}/on-the-way`);
    },
    arriveCustomer(token, orderId) {
      return order(
        token,
        'POST',
        `/api/v1/rider/orders/${encodeURIComponent(orderId)}/arrived-customer`,
      );
    },
    async verifyOtp(token, orderId, otp) {
      await requestJson(
        baseUrl,
        {
          path: `/api/v1/rider/orders/${encodeURIComponent(orderId)}/delivery-otp`,
          method: 'POST',
          body: { otp },
          token,
          requestId: createRequestId(),
        },
        fetchImpl,
      );
    },
    async collect(token, orderId) {
      return parseDoorstepPayment(
        await requestJson(
          baseUrl,
          {
            path: `/api/v1/rider/orders/${encodeURIComponent(orderId)}/payment`,
            method: 'POST',
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
    async deliver(token, orderId, _otp, _handover) {
      const trip = parsePharmacyTrip(
        await requestJson(
          baseUrl,
          {
            path: `/api/v1/rider/orders/${encodeURIComponent(orderId)}/deliver`,
            method: 'POST',
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
      if (trip.status === 'DELIVERED') await orders.clear();
      return trip;
    },
    async parcelPhoto(token, orderId, base64) {
      const bytes = decodeBase64(base64);
      if (bytes.length === 0) throw new ApiError(400, 'Bad request', 'Photo is required');
      const boundary = 'medmateparcel';
      await requestRaw(
        baseUrl,
        {
          path: `/api/v1/rider/orders/${encodeURIComponent(orderId)}/parcel-photo`,
          body: parcelBody(boundary, bytes),
          contentType: `multipart/form-data; boundary=${boundary}`,
          token,
          requestId: createRequestId(),
          method: 'POST',
        },
        fetchImpl,
      );
    },
  };
}

function parcelBody(boundary: string, bytes: Uint8Array): Uint8Array {
  return concat([
    ascii(
      `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="parcel.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`,
    ),
    bytes,
    ascii(`\r\n--${boundary}--\r\n`),
  ]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const body = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    body.set(part, offset);
    offset += part.length;
  }
  return body;
}

function ascii(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index += 1) bytes[index] = value.charCodeAt(index);
  return bytes;
}

function decodeBase64(value: string): Uint8Array {
  const cleaned = value.replace(/\s/g, '');
  if (!cleaned) return new Uint8Array();
  const pad = cleaned.length % 4 === 0 ? '' : '='.repeat(4 - (cleaned.length % 4));
  try {
    const binary = globalThis.atob(cleaned + pad);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return new Uint8Array();
  }
}
