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
  if (!isRecord(payload) || !isRecord(payload.wallet)) throw new Error(rejected);
  const wallet = payload.wallet;
  return {
    balance: readInteger(wallet, 'balance'),
    referralCode: readString(wallet, 'referralCode'),
    referrerCode: readOptionalString(wallet, 'referrerCode'),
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
  const categories = readCategories(value.categories);
  const art = firstArt(categories);
  return {
    id: readString(value, 'id'),
    title: readString(value, 'title'),
    position: readPosition(value.position),
    image: 'image' in value ? readImage(value.image) : art,
    banner: 'banner' in value ? readImage(value.banner) : art,
    categories,
  };
}

function firstArt(categories: SectionCategory[]): SectionImage {
  for (const category of categories) {
    const image = category.images[0];
    if (image !== undefined) return { contentType: image.contentType, url: image.url };
  }
  return { contentType: 'image/jpeg', url: '' };
}

function readCategories(value: unknown): SectionCategory[] {
  if (!Array.isArray(value)) throw new Error(rejected);
  return value.map(readCategory);
}

function readCategory(value: unknown): SectionCategory {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    category: 'category' in value ? readString(value, 'category') : readString(value, 'name'),
    position: readPosition(value.position),
    images: readCategoryImages(value.images),
  };
}

function readCategoryImages(value: unknown): SectionCategoryImage[] {
  if (!Array.isArray(value)) throw new Error(rejected);
  return value.map(readCategoryImage);
}

function readCategoryImage(value: unknown): SectionCategoryImage {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    contentType: 'contentType' in value ? readString(value, 'contentType') : 'image/jpeg',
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
  const distanceKm = readDistance(value.distanceKm);
  return {
    pharmacyId: readString(value, 'pharmacyId'),
    name: readOptionalString(value, 'name'),
    address: readOptionalString(value, 'address'),
    city: readOptionalString(value, 'city'),
    state: readOptionalString(value, 'state'),
    pincode: readOptionalString(value, 'pincode'),
    latitude: readNumber(value, 'latitude'),
    longitude: readNumber(value, 'longitude'),
    distanceKm,
    acceptOnlineOrders: readFlag(value, 'acceptOnlineOrders', true),
    licenceNumber: readOptionalString(value, 'licenceNumber'),
    pharmacistName: readOptionalString(value, 'pharmacistName'),
    openingHours: 'openingHours' in value ? readOpeningHours(value.openingHours) : [],
    closed: readFlag(value, 'closed', false),
    closesOn: 'closesOn' in value ? readClosesOn(value.closesOn) : null,
    opensAt: readOptionalString(value, 'opensAt'),
    deliveryCharge:
      'deliveryCharge' in value && value.deliveryCharge !== null
        ? readDeliveryCharge(value.deliveryCharge)
        : null,
    image: 'image' in value ? readPharmacyImage(value.image) : null,
    banner: 'banner' in value ? readPharmacyImage(value.banner) : null,
    openAllHours: readFlag(value, 'openAllHours', false),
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
  if (!(key in record)) return null;
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(rejected);
  return value;
}

function readFlag(record: Record<string, unknown>, key: string, fallback: boolean): boolean {
  if (!(key in record)) return fallback;
  return readBoolean(record, key);
}

function readDistance(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.length > 0 && Number.isFinite(Number(value))) {
    return Number(value);
  }
  throw new Error(rejected);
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
