import type { NearbyPharmacy } from '../types/home';
import { deliveryMinutes } from './copy';

const closingSoonMinutes = 30;

export type StoreHoursTag = 'closed' | 'soon';

export type PharmacyFilters = {
  openNow: boolean;
  under20: boolean;
  within1Km: boolean;
  freeDelivery: boolean;
};

export const openFilters: PharmacyFilters = {
  openNow: true,
  under20: false,
  within1Km: false,
  freeDelivery: false,
};

export function onlinePharmacies(pharmacies: NearbyPharmacy[]): NearbyPharmacy[] {
  return pharmacies
    .filter((pharmacy) => pharmacy.acceptOnlineOrders)
    .slice()
    .sort((left, right) => left.distanceKm - right.distanceKm);
}

export function matchesQuery(pharmacy: NearbyPharmacy, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return true;
  return [pharmacy.name, pharmacy.address, pharmacy.city].join(' ').toLowerCase().includes(needle);
}

export function matchesFilters(pharmacy: NearbyPharmacy, filters: PharmacyFilters): boolean {
  if (filters.openNow && pharmacy.closed) return false;
  if (filters.under20 && deliveryMinutes(pharmacy.distanceKm) >= 20) return false;
  if (filters.within1Km && pharmacy.distanceKm > 1) return false;
  if (filters.freeDelivery && pharmacy.deliveryCharge?.amount !== '0.00') return false;
  return true;
}

export function openStoreCount(pharmacies: NearbyPharmacy[]): number {
  return pharmacies.filter((pharmacy) => !pharmacy.closed).length;
}

export function nearestFreePharmacy(pharmacies: NearbyPharmacy[]): NearbyPharmacy | null {
  return pharmacies.find((pharmacy) => pharmacy.deliveryCharge?.amount === '0.00') ?? null;
}

export function nearbyHoursKnown(pharmacy: NearbyPharmacy): boolean {
  return pharmacy.closed || pharmacy.closesOn !== null || pharmacy.openingHours.length > 0;
}

export function nearestAllHoursPharmacy(pharmacies: NearbyPharmacy[]): NearbyPharmacy | null {
  return pharmacies.find((pharmacy) => pharmacy.openAllHours) ?? null;
}

export function fastestOpenMinutes(pharmacies: NearbyPharmacy[]): number | null {
  const open = pharmacies.find((pharmacy) => !pharmacy.closed);
  if (open === undefined) return null;
  return deliveryMinutes(open.distanceKm);
}

export function storeHoursTag(
  closed: boolean,
  closesOn: string | null,
  now: Date,
): StoreHoursTag | null {
  if (closed) return 'closed';
  const remaining = minutesUntilClose(closesOn, now);
  if (remaining === null || remaining > closingSoonMinutes) return null;
  return 'soon';
}

function minutesUntilClose(closesOn: string | null, now: Date): number | null {
  if (closesOn === null) return null;
  const close = clockMinutes(closesOn);
  if (close === null) return null;
  const delta = close - kolkataMinutes(now);
  if (delta < 0) return null;
  return delta;
}

function clockMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (match === null) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function kolkataMinutes(now: Date): number {
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
  const [hourText, minuteText] = text.split(':');
  return (Number(hourText) % 24) * 60 + Number(minuteText);
}
