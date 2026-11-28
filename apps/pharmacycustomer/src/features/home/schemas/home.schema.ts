import { isRecord } from '../../../utils/record';
import type {
  AppSection,
  CouponBanner,
  DeliveryCharge,
  HomeCoupon,
  NearbyPharmacy,
  OpeningHour,
  PharmacyImage,
  SectionCategory,
  SectionCategoryImage,
  SectionImage,
  WalletSnapshot,
} from '../types/home';

const rejected = 'Home could not be read';

export function parseAppSections(payload: unknown): AppSection[] {
  if (!isRecord(payload) || !Array.isArray(payload.sections)) throw new Error(rejected);
  return payload.sections.map(readSection);
}

export function parseNearbyPharmacies(payload: unknown): NearbyPharmacy[] {
  if (!isRecord(payload) || !Array.isArray(payload.pharmacies)) throw new Error(rejected);
  return payload.pharmacies.map(readPharmacy);
}

export function parseWallet(payload: unknown): WalletSnapshot {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    balance: readInteger(payload, 'balance'),
    referralCode: readString(payload, 'referralCode'),
    referrerCode: readOptionalString(payload, 'referrerCode'),
  };
}

export function parseCoupons(payload: unknown): HomeCoupon[] {
  if (!isRecord(payload) || !Array.isArray(payload.coupons)) throw new Error(rejected);
  return payload.coupons.flatMap((item) => {
    const coupon = readCoupon(item);
    return coupon === null ? [] : [coupon];
  });
}

function readSection(value: unknown): AppSection {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    title: readString(value, 'title'),
    position: readPosition(value.position),
    image: readImage(value.image),
    banner: readImage(value.banner),
    categories: readCategories(value.categories),
  };
}

function readCategories(value: unknown): SectionCategory[] {
  if (!Array.isArray(value)) throw new Error(rejected);
  return value.map(readCategory);
}

function readCategory(value: unknown): SectionCategory {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    category: readString(value, 'category'),
    position: readPosition(value.position),
    images: readCategoryImages(value.images),
  };
}

function readCategoryImages(value: unknown): SectionCategoryImage[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error(rejected);
  return value.map(readCategoryImage);
}

function readCategoryImage(value: unknown): SectionCategoryImage {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    contentType: readString(value, 'contentType'),
    url: readString(value, 'url'),
  };
}

function readImage(value: unknown): SectionImage {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    contentType: readString(value, 'contentType'),
    url: readString(value, 'url'),
  };
}

function readCoupon(value: unknown): HomeCoupon | null {
  if (!isRecord(value)) throw new Error(rejected);
  if (!readBoolean(value, 'active')) return null;
  return {
    id: readString(value, 'id'),
    title: readString(value, 'title'),
    code: readString(value, 'code'),
    banner: readBanner(value.banner),
  };
}

function readBanner(value: unknown): CouponBanner {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    contentType: readString(value, 'contentType'),
    url: readString(value, 'url'),
  };
}

function readPharmacy(value: unknown): NearbyPharmacy {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    pharmacyId: readString(value, 'pharmacyId'),
    name: readOptionalString(value, 'name'),
    address: readOptionalString(value, 'address'),
    city: readOptionalString(value, 'city'),
    state: readOptionalString(value, 'state'),
    pincode: readOptionalString(value, 'pincode'),
    latitude: readNumber(value, 'latitude'),
    longitude: readNumber(value, 'longitude'),
    distanceKm: readNumber(value, 'distanceKm'),
    acceptOnlineOrders: readBoolean(value, 'acceptOnlineOrders'),
    licenceNumber: readOptionalString(value, 'licenceNumber'),
    pharmacistName: readOptionalString(value, 'pharmacistName'),
    openingHours: readOpeningHours(value.openingHours),
    closed: readBoolean(value, 'closed'),
    closesOn: readClosesOn(value.closesOn),
    deliveryCharge: readDeliveryCharge(value.deliveryCharge),
    image: readPharmacyImage(value.image),
    banner: readPharmacyImage(value.banner),
    openAllHours: readBoolean(value, 'openAllHours'),
  };
}

function readPharmacyImage(value: unknown): PharmacyImage | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new Error(rejected);
  return { url: readString(value, 'url') };
}

function readOpeningHours(value: unknown): OpeningHour[] {
  if (!Array.isArray(value)) throw new Error(rejected);
  return value.map(readOpeningHour);
}

function readOpeningHour(value: unknown): OpeningHour {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    day: readString(value, 'day'),
    closed: readBoolean(value, 'closed'),
    opensAt: readOptionalString(value, 'opensAt'),
    closesAt: readOptionalString(value, 'closesAt'),
  };
}

function readClosesOn(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) throw new Error(rejected);
  return value;
}

function readDeliveryCharge(value: unknown): DeliveryCharge {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    amount: readString(value, 'amount'),
    distanceKm: readNumber(value, 'distanceKm'),
  };
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) throw new Error(rejected);
  return value;
}

function readOptionalString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(rejected);
  return value;
}

function readInteger(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error(rejected);
  return value;
}

function readPosition(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new Error(rejected);
  return value;
}

function readNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(rejected);
  return value;
}

function readBoolean(record: Record<string, unknown>, key: string): boolean {
  const value = record[key];
  if (typeof value !== 'boolean') throw new Error(rejected);
  return value;
}
