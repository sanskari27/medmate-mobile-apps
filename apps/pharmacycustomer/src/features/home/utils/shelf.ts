import { moneyAmount } from './search';
import { catalogPageSize } from './listing';
import { searchFailed } from './copy';
import type { PharmacyShelf, ShelfItem, ShelfRequest } from '../types/shelf';

export function shelfPath(request: ShelfRequest): string {
  const params = new URLSearchParams();
  const query = request.query.trim();
  if (query.length > 0) params.set('q', query);
  if (request.rx !== 'all') params.set('rx', request.rx);
  if (request.category !== null) {
    params.set('category', request.category);
    params.set('page', String(request.page));
    params.set('size', String(catalogPageSize));
  }
  const text = params.toString();
  const path = `/api/v1/customer/pharmacies/${encodeURIComponent(request.pharmacyId)}/catalog`;
  if (text.length === 0) return path;
  return `${path}?${text}`;
}

export type ShelfSection = {
  name: string;
  total: number;
  items: ShelfItem[];
};

export function shelfSections(
  shelf: PharmacyShelf,
  expanded: Record<string, ShelfItem[]>,
): ShelfSection[] {
  return shelf.categories
    .map((category, index) => ({
      name: category.name,
      total: category.total,
      index,
      items:
        expanded[category.name] ?? shelf.items.filter((item) => item.category === category.name),
    }))
    .sort((left, right) => right.total - left.total || left.index - right.index)
    .map(({ name, total, items }) => ({ name, total, items }));
}

export function categoryLine(names: string[]): string | null {
  const shown = names.filter((name) => name.trim().toLowerCase() !== 'other');
  if (shown.length === 0) return null;
  return shown.join(' · ');
}

export function itemTitle(item: ShelfItem): string {
  const display = item.displayName?.trim() ?? '';
  if (display.length > 0) return display;
  const name = item.name?.trim() ?? '';
  if (name.length > 0) return name;
  return 'Medicine';
}

export function shelfDiscount(item: ShelfItem): number | null {
  const marked = moneyAmount(item.onlineMrp);
  const price = moneyAmount(item.onlinePrice);
  if (marked === null || price === null || marked <= 0 || price >= marked) return null;
  return Math.round(((marked - price) / marked) * 100);
}

export function basketTotal(items: ShelfItem[], basket: Record<string, number>): number {
  const prices = new Map<string, number>();
  for (const item of items) {
    const price = moneyAmount(item.onlinePrice);
    if (price === null) continue;
    prices.set(item.productId, price);
  }
  let total = 0;
  for (const [productId, qty] of Object.entries(basket)) {
    const price = prices.get(productId);
    if (price === undefined || qty <= 0) continue;
    total += price * qty;
  }
  return total;
}

export function failureNotice(payload: unknown): string {
  if (typeof payload === 'string' && payload.length > 0) return payload;
  return searchFailed;
}

export async function collectShelfCategory(
  load: (page: number) => Promise<PharmacyShelf | null>,
): Promise<ShelfItem[] | null> {
  const items: ShelfItem[] = [];
  let page = 1;
  let total = 0;
  for (;;) {
    const result = await load(page);
    if (result === null) return null;
    total = result.total;
    items.push(...result.items);
    if (result.items.length === 0 || items.length >= total) return items;
    page += 1;
  }
}
