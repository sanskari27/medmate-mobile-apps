import { spacing, storeAccents } from '@medmate/theme';

import type { CatalogHit } from '../../care/types/care';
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

const chipLimit = 8;

/** Home chips: the first category of every section, then the second of every section, and so on. */
export function categoryChips(sections: AppSection[]): string[] {
  const rows = sections
    .slice()
    .sort((left, right) => left.position - right.position)
    .map((section) =>
      section.categories.slice().sort((left, right) => left.position - right.position),
    );
  const longest = Math.max(0, ...rows.map((row) => row.length));
  const names = Array.from({ length: longest }, (_, place) =>
    rows.flatMap((row) => row.slice(place, place + 1).map((category) => category.category)),
  ).flat();
  return [...new Set(names)].slice(0, chipLimit);
}
