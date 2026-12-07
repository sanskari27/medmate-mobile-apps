import { ApiError, errorDetail } from '../../../../services/api/problem';
import { isRecord } from '../../../../utils/record';
import { phoneTel } from '../../utils/phone';

export {
  slideConfirmed as arrivalConfirmed,
  slideInset as arrivalInset,
  slideKnob as arrivalKnob,
  slideOffset as arrivalOffset,
  slideTravel as arrivalTravel,
} from '../../components/SlideToConfirm/slide';

export const tripSteps = [
  'Go to pharmacy',
  'Collect order',
  'Go to customer',
  'Hand over to customer',
] as const;

export type TripStep = (typeof tripSteps)[number];

export type TripPharmacy = {
  name: string;
  phone: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
};

export type TripDrop = {
  name: string;
  phone: string | null;
  address: string;
  landmark: string | null;
  note: string | null;
  latitude: number | null;
  longitude: number | null;
};

export const emptyDrop: TripDrop = {
  name: '',
  phone: null,
  address: '',
  landmark: null,
  note: null,
  latitude: null,
  longitude: null,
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
  drop: TripDrop;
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
  if (status === 'RIDER_ARRIVED_CUSTOMER' || status === 'DELIVERED') return 3;
  return 0;
}

export function tripStepLabel(index: number): string {
  const step = tripSteps[index] ?? tripSteps[0];
  return `Step ${index + 1} of ${tripSteps.length}, ${step}`;
}

function orderHead(orderId: string): string {
  const compact = orderId.replace(/-/g, '').toUpperCase();
  return compact.slice(0, 6) || 'ORDER';
}

export function tripReference(orderId: string): string {
  return `MM-${orderHead(orderId)}`;
}

export function pharmacistCode(orderId: string): string {
  return `#${orderHead(orderId)}`;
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
  return phoneTel(phone);
}

export function mapsDestinationUrl(place: {
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
}): string | null {
  if (place.latitude != null && place.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
  }
  const query = [place.name, place.address].filter(Boolean).join(', ');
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
    drop: readDrop(value.address, value.deliveryInstructions, value.customer),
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

function readDrop(address: unknown, instructions: unknown, customer: unknown): TripDrop {
  const place = readAddress(address);
  const person = readCustomer(customer);
  return {
    name: place.name || person.name,
    phone: place.phone ?? person.phone,
    address: place.address,
    landmark: place.landmark,
    note: readNote(instructions),
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

function readAddress(value: unknown): Omit<TripDrop, 'note'> {
  if (value == null) return emptyDrop;
  if (!isRecord(value)) throw rejected();
  const address = [text(value.line1), text(value.line2), text(value.city), text(value.pincode)]
    .filter(Boolean)
    .join(', ');
  const latitude = coordinate(value.latitude, 90);
  const longitude = coordinate(value.longitude, 180);
  if ((latitude == null) !== (longitude == null)) throw rejected();
  return {
    name: text(value.receiverName),
    phone: text(value.receiverPhone) || null,
    address,
    landmark: text(value.landmark) || null,
    latitude,
    longitude,
  };
}

function readCustomer(value: unknown): { name: string; phone: string | null } {
  if (value == null) return { name: '', phone: null };
  if (!isRecord(value)) throw rejected();
  return { name: text(value.displayName), phone: text(value.phone) || null };
}

function readNote(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== 'string') throw rejected();
  return text(value) || null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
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
