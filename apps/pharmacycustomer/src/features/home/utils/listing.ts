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

export type CategoryHeaderFacts = {
  brands: number;
  withoutPrescription: number;
  needsPrescription: number;
};

export function categoryHeaderFacts(hits: CatalogHit[]): CategoryHeaderFacts {
  const brands = new Set<string>();
  let withoutPrescription = 0;
  let needsPrescription = 0;
  for (const hit of hits) {
    const marketer = hit.marketerName?.trim() ?? '';
    if (marketer.length > 0) brands.add(marketer);
    if (hit.rxRequired) needsPrescription += 1;
    else withoutPrescription += 1;
  }
  return { brands: brands.size, withoutPrescription, needsPrescription };
}

export function categoryArt(
  sections: AppSection[],
  category: string,
  hits: CatalogHit[],
): string | null {
  for (const section of sections) {
    for (const item of section.categories) {
      if (item.category !== category) continue;
      const image = item.images[0];
      if (image !== undefined) return image.url;
    }
  }
  for (const hit of hits) {
    if (hit.image !== null) return hit.image;
  }
  return null;
}

export function storeAccent(index: number): { bg: string; ink: string } {
  const accent = accents[index % accents.length];
  return accent ?? accents[0];
}

export function headerTop(insetTop: number): number {
  if (insetTop < 0) return 0;
  return insetTop;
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
        left.position - right.position ||
        left.title.localeCompare(right.title) ||
        left.id.localeCompare(right.id),
    );
  for (const section of blocks) {
    const categories = section.categories
      .slice()
      .sort(
        (left, right) =>
          left.position - right.position || left.category.localeCompare(right.category),
      );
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
  for (;;) {
    const result = await load(page);
    if (result === null) return null;
    total = result.total;
    if (result.items.length === 0) return { items, total };
    items.push(...result.items);
    if (items.length >= total) return { items, total };
    page += 1;
  }
}
