import type { ProductFacts } from '../types/product-facts';
import { moneyAmount } from './search';
import { catalogPageSize } from './listing';
import { searchFailed } from './copy';
import type { PharmacyShelf, ShelfItem, ShelfRequest } from '../types/shelf';

export function shelfPath(request: ShelfRequest): string {
  const params = new URLSearchParams();
  params.set('page', String(request.page));
  params.set('size', String(catalogPageSize));
  return `/api/v1/customer/pharmacies/${encodeURIComponent(request.pharmacyId)}/catalog?${params.toString()}`;
}

export function filterShelf(shelf: PharmacyShelf, request: ShelfRequest): PharmacyShelf {
  const query = request.query.trim().toLowerCase();
  const items = shelf.items.filter((item) => {
    if (request.category !== null && item.category !== request.category) return false;
    if (request.rx === 'otc' && item.rxRequired) return false;
    if (request.rx === 'required' && !item.rxRequired) return false;
    if (query.length === 0) return true;
    const title = `${item.displayName ?? ''} ${item.name ?? ''}`.toLowerCase();
    return title.includes(query);
  });
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  return {
    categories: [...counts.entries()].map(([name, total]) => ({ name, total })),
    items,
    page: 1,
    size: items.length,
    total: items.length,
  };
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

export function itemFacts(item: ShelfItem): ProductFacts {
  const price = moneyAmount(item.onlinePrice) ?? 0;
  const marked = moneyAmount(item.onlineMrp);
  return {
    name: itemTitle(item),
    detail: item.pack?.trim() || null,
    image: item.image,
    price,
    marked: marked !== null && marked > price ? marked : null,
    off: shelfDiscount(item),
    rxRequired: item.rxRequired,
  };
}
