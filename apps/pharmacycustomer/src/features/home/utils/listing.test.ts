import { storeAccents } from '@medmate/theme';

import type { CatalogHit, CatalogPage } from '../../care/types/care';
import type { AppSection, SectionCategory } from '../types/home';
import {
  categoryArt,
  categoryHeaderFacts,
  collectCatalog,
  headerTop,
  listingOrder,
  otherStoreNames,
  productArtSize,
  productCardWidth,
  storeAccent,
} from './listing';

function hit(name: string, price: number): CatalogHit {
  return {
    productId: name,
    name,
    price,
    image: null,
    rxRequired: false,
    marketerName: null,
    pack: null,
    productForm: null,
    composition: null,
    onlineMrp: null,
    onlinePrice: null,
  };
}

function category(name: string, position: number): SectionCategory {
  return {
    id: name,
    category: name,
    position,
    images: [
      { id: `${name}-image`, contentType: 'image/jpeg', url: 'https://cdn.example/item.jpg' },
    ],
  };
}

function section(
  id: string,
  title: string,
  position: number,
  categories: SectionCategory[],
): AppSection {
  return {
    id,
    title,
    position,
    image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
    banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
    categories,
  };
}

describe('category listing helpers', () => {
  it('keeps the header below the status bar', () => {
    expect(headerTop(-4)).toBe(0);
    expect(headerTop(0)).toBe(0);
    expect(headerTop(47)).toBe(47);
  });

  it('sizes a three-column card from the screen width', () => {
    expect(productCardWidth(0)).toBe(0);
    expect(productCardWidth(400)).toBe(117);
    expect(productArtSize(0)).toBe(0);
    expect(productArtSize(117)).toBe(101);
  });

  it('cycles store colours and falls back when the index is negative', () => {
    expect(storeAccent(0)).toBe(storeAccents.ortho);
    expect(storeAccent(6)).toBe(storeAccents.ortho);
    expect(storeAccent(-1)).toBe(storeAccents.ortho);
  });

  it('lists the other categories in section order and skips the open one', () => {
    const names = otherStoreNames(
      [
        section('later', 'Care', 1, [category('Zinc', 0), category('Pain', 0)]),
        section('same-b', 'Care', 0, [category('Pain', 1)]),
        section('same-a', 'Care', 0, [
          category('Baby', 1),
          category('Heart', 0),
          category('Baby', 2),
        ]),
      ],
      'Pain',
    );
    expect(names).toEqual(['Heart', 'Baby', 'Zinc']);
  });

  it('counts brands and prescriptions and picks the category picture', () => {
    const pictured = hit('Belt', 30);
    pictured.image = 'https://cdn.example/belt.jpg';
    pictured.marketerName = ' Moov ';
    const sameBrand = hit('Gel', 20);
    sameBrand.marketerName = 'Moov';
    sameBrand.rxRequired = true;
    const blank = hit('Spray', 10);
    blank.marketerName = ' ';
    expect(categoryHeaderFacts([pictured, sameBrand, blank])).toEqual({
      brands: 1,
      withoutPrescription: 2,
      needsPrescription: 1,
    });
    const bare = category('Pain', 0);
    bare.images = [];
    expect(categoryArt([section('care', 'Care', 0, [bare])], 'Pain', [pictured])).toBe(
      pictured.image,
    );
    expect(
      categoryArt([section('care', 'Care', 0, [category('Skin', 0)])], 'Pain', [blank]),
    ).toBeNull();
    expect(categoryArt([section('care', 'Care', 0, [category('Pain', 0)])], 'Pain', [])).toBe(
      'https://cdn.example/item.jpg',
    );
  });

  it('keeps server order until a price sort is chosen', () => {
    const hits = [hit('Belt', 30), hit('Spray', 10)];
    expect(listingOrder(hits, 'recommended')).toBe(hits);
    expect(listingOrder(hits, 'priceAsc').map((item) => item.name)).toEqual(['Spray', 'Belt']);
    expect(listingOrder(hits, 'priceDesc').map((item) => item.name)).toEqual(['Belt', 'Spray']);
  });

  it('collects every catalog page and stops when a page is empty or refused', async () => {
    const first: CatalogPage = { items: [hit('Belt', 30)], total: 2 };
    const second: CatalogPage = { items: [hit('Spray', 10)], total: 2 };
    await expect(collectCatalog(async (page) => (page === 1 ? first : second))).resolves.toEqual({
      items: [first.items[0], second.items[0]],
      total: 2,
    });
    await expect(
      collectCatalog(async (page) =>
        page === 1 ? { items: [hit('Belt', 30)], total: 5 } : { items: [], total: 5 },
      ),
    ).resolves.toEqual({ items: [hit('Belt', 30)], total: 5 });
    await expect(collectCatalog(async () => null)).resolves.toBeNull();
    await expect(collectCatalog(async (page) => (page === 1 ? first : null))).resolves.toBeNull();
  });
});
