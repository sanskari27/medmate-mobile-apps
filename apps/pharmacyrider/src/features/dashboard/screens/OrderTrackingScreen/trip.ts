import { ApiError, errorDetail } from '../../../../services/api/problem';
import { isRecord } from '../../../../utils/record';

export const tripSteps = [
  'Go to pharmacy',
  'Collect order',
  'Go to customer',
  'Mark order complete',
] as const;

export type TripStep = (typeof tripSteps)[number];

export type TripPharmacy = {
  name: string;
  phone: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
};

export type PharmacyTrip = {
  orderId: string;
  status: string;
  deliveryType: string;
  paymentMethod: string;
  payable: string;
  itemCount: number;
  parcelCount: number;
  requiresPrescription: boolean;
  pharmacy: TripPharmacy;
};

const emptyPharmacy: TripPharmacy = {
  name: '',
  phone: null,
  address: '',
  latitude: null,
  longitude: null,
};

export function tripStepIndex(status: string): 0 | 1 | 2 | 3 {
  if (status === 'RIDER_ARRIVED_PHARMACY') return 1;
  if (status === 'RIDER_ON_THE_WAY') return 2;
  if (status === 'DELIVERED') return 3;
  return 0;
}

export function tripStepLabel(index: number): string {
  const step = tripSteps[index] ?? tripSteps[0];
  return `Step ${index + 1} of ${tripSteps.length}, ${step}`;
}

function orderTail(orderId: string): string {
  const compact = orderId.replace(/-/g, '').toUpperCase();
  return compact.slice(-6) || 'ORDER';
}

export function tripReference(orderId: string): string {
  return `MM-${orderTail(orderId)}`;
}

export function pharmacistCode(orderId: string): string {
  return `#${orderTail(orderId)}`;
}

export const arrivalKnob = 52;
export const arrivalInset = 5;

export function arrivalTravel(width: number): number {
  if (!Number.isFinite(width) || width <= 0) return 0;
  return Math.max(0, width - arrivalKnob - arrivalInset * 2);
}

export function arrivalOffset(pageX: number, origin: number, travel: number): number {
  if (!Number.isFinite(pageX) || !Number.isFinite(origin) || travel <= 0) return 0;
  const delta = pageX - origin;
  if (delta <= 0) return 0;
  if (delta >= travel) return travel;
  return delta;
}

export function arrivalConfirmed(offset: number, travel: number): boolean {
  return travel > 0 && offset >= travel * 0.8;
}

export function deliveryKind(type: string): string {
  if (type === 'INSTANT') return 'Express';
  if (type === 'STANDARD') return 'Standard';
  return type;
}

export function pharmacyMark(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .flatMap((word) => word.split(/(?=[A-Z])/))
    .filter(Boolean);
  const initials = parts
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (initials.length >= 2) return initials;
  const compact = name.replace(/[^A-Za-z0-9]/g, '');
  if (!compact) return 'MM';
  return compact.slice(0, 2).toUpperCase();
}

export function collectLabel(payable: string): string {
  const amount = Number(payable);
  if (!Number.isFinite(amount)) return `COLLECT ₹${payable}`;
  const shown = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `COLLECT ₹${shown}`;
}

export function parcelLine(parcels: number, items: number): string {
  const parcel = parcels === 1 ? '1 parcel' : `${parcels} parcels`;
  const item = items === 1 ? '1 item' : `${items} items`;
  return `${parcel} · ${item}`;
}

export function pharmacyTel(phone: string | null): string | null {
  if (!phone) return null;
  const compact = phone.replace(/[^\d+]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  // iOS 17 rejects a raw "+" when it builds the URL for Linking.openURL.
  return `tel:${encodeURIComponent(`+${digits}`)}`;
}

export function mapsDestinationUrl(pharmacy: TripPharmacy): string | null {
  if (pharmacy.latitude != null && pharmacy.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;
  }
  const query = [pharmacy.name, pharmacy.address].filter(Boolean).join(', ');
  if (!query) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export async function openTripLink(
  url: string | null,
  open: (url: string) => Promise<unknown>,
): Promise<string | null> {
  if (!url) return null;
  try {
    await open(url);
    return null;
  } catch (error) {
    return errorDetail(error);
  }
}

export function parsePharmacyTrip(value: unknown): PharmacyTrip {
  if (!isRecord(value)) throw rejected();
  const { id, status, deliveryType, paymentMethod, payable, lines, pharmacies } = value;
  if (typeof id !== 'string' || !id) throw rejected();
  if (typeof status !== 'string' || !status) throw rejected();
  if (typeof deliveryType !== 'string' || typeof paymentMethod !== 'string') throw rejected();
  if (typeof payable !== 'string') throw rejected();
  if (!Array.isArray(lines) || !Array.isArray(pharmacies)) throw rejected();
  let itemCount = 0;
  let requiresPrescription = false;
  for (const line of lines) {
    if (!isRecord(line)) throw rejected();
    if (typeof line.qty !== 'number' || !Number.isInteger(line.qty) || line.qty < 1)
      throw rejected();
    if (typeof line.requiresPrescription !== 'boolean') throw rejected();
    itemCount += line.qty;
    if (line.requiresPrescription) requiresPrescription = true;
  }
  const pharmacy = readPharmacy(pharmacies[0]);
  return {
    orderId: id,
    status,
    deliveryType,
    paymentMethod,
    payable,
    itemCount,
    parcelCount: pharmacies.length,
    requiresPrescription,
    pharmacy,
  };
}

function readPharmacy(value: unknown): TripPharmacy {
  if (value == null) return emptyPharmacy;
  if (!isRecord(value)) throw rejected();
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const phone = typeof value.phone === 'string' && value.phone.trim() ? value.phone.trim() : null;
  const street = typeof value.address === 'string' ? value.address.trim() : '';
  const city = typeof value.city === 'string' ? value.city.trim() : '';
  const address = [street, city].filter(Boolean).join(', ');
  const latitude = coordinate(value.latitude, 90);
  const longitude = coordinate(value.longitude, 180);
  if ((latitude == null) !== (longitude == null)) throw rejected();
  return { name, phone, address, latitude, longitude };
}

function coordinate(value: unknown, limit: number): number | null {
  if (value == null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -limit || value > limit) {
    throw rejected();
  }
  return value;
}

function rejected(): ApiError {
  return new ApiError(500, 'Unexpected response', 'Order was not accepted');
}
