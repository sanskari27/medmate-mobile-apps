import { isRecord } from '../../../utils/record';
import type { PharmacyShelf, ShelfCategory, ShelfItem, StoreCoupon } from '../types/shelf';

const rejected = 'Pharmacy could not be read';

export function parsePharmacyShelf(payload: unknown): PharmacyShelf {
  if (!isRecord(payload) || !Array.isArray(payload.categories) || !Array.isArray(payload.items)) {
    throw new Error(rejected);
  }
  return {
    categories: payload.categories.map(readCategory),
    items: payload.items.map(readItem),
    page: readCount(payload.page, false),
    size: readCount(payload.size, true),
    total: readCount(payload.total, true),
  };
}

export function parseStoreCoupons(payload: unknown): StoreCoupon[] {
  if (!isRecord(payload) || !Array.isArray(payload.coupons)) throw new Error(rejected);
  return payload.coupons.map(readCoupon);
}

function readCategory(value: unknown): ShelfCategory {
  if (!isRecord(value)) throw new Error(rejected);
  const name = readString(value, 'name');
  if (name.length === 0) throw new Error(rejected);
  return { name, total: readCount(value.total, true) };
}

function readItem(value: unknown): ShelfItem {
  if (!isRecord(value)) throw new Error(rejected);
  const productId = readString(value, 'productId');
  const category = readString(value, 'category');
  if (productId.length === 0 || category.length === 0) throw new Error(rejected);
  if (typeof value.rxRequired !== 'boolean') throw new Error(rejected);
  return {
    productId,
    name: readNullable(value, 'name'),
    displayName: readNullable(value, 'displayName'),
    image: readNullable(value, 'image'),
    rxRequired: value.rxRequired,
    pack: readNullable(value, 'pack'),
    category,
    onlineMrp: readMoney(value, 'onlineMrp'),
    onlinePrice: readMoney(value, 'onlinePrice'),
  };
}

function readCoupon(value: unknown): StoreCoupon {
  if (!isRecord(value)) throw new Error(rejected);
  const id = readString(value, 'id');
  const code = readString(value, 'code');
  const title = readString(value, 'title');
  const discountType = readDiscount(value.discountType);
  const discountValue = readMoney(value, 'discountValue');
  if (id.length === 0 || code.length === 0 || title.length === 0) throw new Error(rejected);
  return { id, code, title, discountType, discountValue };
}

function readDiscount(value: unknown): StoreCoupon['discountType'] {
  if (value === 'pct' || value === 'flat') return value;
  throw new Error(rejected);
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string') throw new Error(rejected);
  return value.trim();
}

function readNullable(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(rejected);
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed;
}

function readMoney(record: Record<string, unknown>, key: string): string {
  const value = readString(record, key);
  if (!/^\d+\.\d{2}$/.test(value)) throw new Error(rejected);
  return value;
}

function readCount(value: unknown, allowZero: boolean): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error(rejected);
  if (value < 0 || (!allowZero && value < 1)) throw new Error(rejected);
  return value;
}
