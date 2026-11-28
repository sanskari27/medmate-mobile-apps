import { spacing, storeAccents } from '@medmate/theme';

import type { CatalogHit, CatalogPage } from '../../care/types/care';
import type { AppSection } from '../types/home';
import { sortHits } from './search';

export const catalogPageSize = 100;

export type CategorySort = 'recommended' | 'priceAsc' | 'priceDesc';

const accents = [
  storeAccents.ortho,
  storeAccents.baby,
  storeAccents.women,
  storeAccents.diabetes,
  storeAccents.heart,
  storeAccents.elderly,
] as const;

export function storeAccent(index: number): { bg: string; ink: string } {
  const accent = accents[index % accents.length];
  return accent ?? accents[0];
}

export function headerTop(insetTop: number): number {
  const next = insetTop - spacing.xl;
  if (next < 0) return 0;
  return next;
}

export function productCardWidth(screenWidth: number): number {
  const available = screenWidth - spacing.lg * 2 - spacing.sm * 2;
  if (available <= 0) return 0;
  return Math.floor(available / 3);
}

export function productArtSize(cardWidth: number): number {
  const art = cardWidth - spacing.sm * 2;
  if (art <= 0) return 0;
  return art;
}

export function otherStoreNames(sections: AppSection[], current: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const blocks = sections
    .slice()
    .sort(
      (left, right) =>
        left.position - right.position || left.title.localeCompare(right.title) || left.id.localeCompare(right.id),
    );
  for (const section of blocks) {
    const categories = section.categories
      .slice()
      .sort((left, right) => left.position - right.position || left.category.localeCompare(right.category));
    for (const category of categories) {
      if (category.category === current || seen.has(category.category)) continue;
      seen.add(category.category);
      names.push(category.category);
    }
  }
  return names;
}

export function listingOrder(hits: CatalogHit[], sort: CategorySort): CatalogHit[] {
  if (sort === 'priceAsc') return sortHits(hits, 'priceAsc');
  if (sort === 'priceDesc') return sortHits(hits, 'priceDesc');
  return hits;
}

export async function collectCatalog(
  load: (page: number) => Promise<CatalogPage | null>,
): Promise<CatalogPage | null> {
  const items: CatalogHit[] = [];
  let page = 1;
  let total = 0;
  for (; ;) {
    const result = await load(page);
    if (result === null) return null;
    total = result.total;
    if (result.items.length === 0) return { items, total };
    items.push(...result.items);
    if (items.length >= total) return { items, total };
    page += 1;
  }
}
