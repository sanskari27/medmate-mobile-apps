import type { CatalogHit } from '../../care/types/care';
import type { ProductFacts } from '../types/product-facts';

export type SearchFilter = 'all' | 'otc' | 'rx' | 'deal';
export type SearchSort = 'relevance' | 'name' | 'priceAsc' | 'priceDesc' | 'discount';

export const dealPercent = 15;

export type FilterCounts = {
  otc: number;
  rx: number;
  deal: number;
};

export function moneyAmount(value: string | null): number | null {
  if (value === null || !/^\d+(\.\d+)?$/.test(value)) return null;
  return Number(value);
}

export function sellingPrice(hit: CatalogHit): number {
  return moneyAmount(hit.onlinePrice) ?? hit.price;
}

export function markedPrice(hit: CatalogHit): number | null {
  const selling = sellingPrice(hit);
  const online = moneyAmount(hit.onlineMrp);
  if (online !== null && online > selling) return online;
  const listed = moneyAmount(hit.onlinePrice);
  if (listed !== null && hit.price > listed) return hit.price;
  return null;
}

export function discountPercent(hit: CatalogHit): number | null {
  const marked = markedPrice(hit);
  const price = sellingPrice(hit);
  if (marked === null || marked <= 0 || price >= marked) return null;
  return Math.round(((marked - price) / marked) * 100);
}

export function productDetail(hit: CatalogHit): string | null {
  const parts = [hit.composition, hit.pack, hit.productForm, hit.marketerName].filter(
    (part): part is string => part !== null && part.length > 0,
  );
  return parts.length === 0 ? null : parts.join(' · ');
}

export function isDeal(hit: CatalogHit): boolean {
  const discount = discountPercent(hit);
  return discount !== null && discount >= dealPercent;
}

export function filterCounts(hits: CatalogHit[]): FilterCounts {
  return {
    otc: hits.filter((hit) => !hit.rxRequired).length,
    rx: hits.filter((hit) => hit.rxRequired).length,
    deal: hits.filter((hit) => isDeal(hit)).length,
  };
}

export function filterHits(hits: CatalogHit[], filter: SearchFilter): CatalogHit[] {
  if (filter === 'otc') return hits.filter((hit) => !hit.rxRequired);
  if (filter === 'rx') return hits.filter((hit) => hit.rxRequired);
  if (filter === 'deal') return hits.filter((hit) => isDeal(hit));
  return hits;
}

export function sortHits(hits: CatalogHit[], sort: SearchSort): CatalogHit[] {
  if (sort === 'relevance') return hits;
  const next = [...hits];
  if (sort === 'name') {
    next.sort(
      (left, right) =>
        left.name.localeCompare(right.name) || left.productId.localeCompare(right.productId),
    );
  }
  if (sort === 'priceAsc') {
    next.sort(
      (left, right) =>
        sellingPrice(left) - sellingPrice(right) || left.name.localeCompare(right.name),
    );
  }
  if (sort === 'priceDesc') {
    next.sort(
      (left, right) =>
        sellingPrice(right) - sellingPrice(left) || left.name.localeCompare(right.name),
    );
  }
  if (sort === 'discount') {
    next.sort(
      (left, right) =>
        (discountPercent(right) ?? -1) - (discountPercent(left) ?? -1) ||
        left.name.localeCompare(right.name),
    );
  }
  return next;
}

export function hitFacts(hit: CatalogHit): ProductFacts {
  return {
    name: hit.name,
    detail: productDetail(hit),
    image: hit.image,
    price: sellingPrice(hit),
    marked: markedPrice(hit),
    off: discountPercent(hit),
    rxRequired: hit.rxRequired,
  };
}
