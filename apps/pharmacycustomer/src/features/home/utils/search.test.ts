import type { CatalogHit } from '../../care/types/care';
import {
  discountPercent,
  filterCounts,
  filterHits,
  markedPrice,
  moneyAmount,
  productDetail,
  sellingPrice,
  sortHits,
} from './search';

function hit(name: string, extra: Partial<CatalogHit> = {}): CatalogHit {
  return {
    productId: name,
    name,
    price: 10,
    image: null,
    rxRequired: false,
    marketerName: null,
    pack: null,
    productForm: null,
    composition: null,
    onlineMrp: null,
    onlinePrice: null,
    ...extra,
  };
}

describe('search catalogue helpers', () => {
  const zinc = hit('Zinc', {
    productId: 'Z',
    price: 40,
    onlineMrp: '50.00',
    onlinePrice: '40.00',
  });
  const aspirin = hit('Aspirin', { productId: 'A', price: 10, rxRequired: true });
  const calcium = hit('Calcium', {
    productId: 'C',
    price: 30,
    onlineMrp: '30.00',
    onlinePrice: '28.00',
  });
  const hits = [zinc, aspirin, calcium];

  it('reads money, selling price, and a discount only when the marked price is higher', () => {
    expect(moneyAmount(null)).toBeNull();
    expect(moneyAmount('nope')).toBeNull();
    expect(moneyAmount('12.50')).toBe(12.5);
    expect(sellingPrice(aspirin)).toBe(10);
    expect(sellingPrice(calcium)).toBe(28);
    expect(discountPercent(aspirin)).toBeNull();
    expect(discountPercent(zinc)).toBe(20);
    expect(markedPrice(zinc)).toBe(50);
    expect(discountPercent(calcium)).toBe(7);
    expect(
      discountPercent(hit('Free', { price: 0, onlineMrp: '0.00', onlinePrice: '0.00' })),
    ).toBeNull();
    expect(discountPercent(hit('Up', { onlineMrp: '10.00', onlinePrice: '12.00' }))).toBeNull();
    expect(discountPercent(hit('Bad', { onlineMrp: '10.00', onlinePrice: 'abc' }))).toBeNull();
    const listed = hit('Listed', { price: 30, onlinePrice: '20.00' });
    expect(markedPrice(listed)).toBe(30);
    expect(discountPercent(listed)).toBe(33);
    const preferred = hit('Both', { price: 80, onlineMrp: '50.00', onlinePrice: '40.00' });
    expect(markedPrice(preferred)).toBe(50);
    expect(
      productDetail(
        hit('Packed', {
          composition: 'Paracetamol (650mg)',
          pack: 'Strip of 15 tablets',
          productForm: 'Tablet',
          marketerName: 'GSK',
        }),
      ),
    ).toBe('Paracetamol (650mg) · Strip of 15 tablets · Tablet · GSK');
    expect(productDetail(hit('Pack', { pack: 'Bottle' }))).toBe('Bottle');
    expect(productDetail(hit('Bare', { pack: '' }))).toBeNull();
  });

  it('counts and applies the filters that the current results can satisfy', () => {
    expect(filterCounts(hits)).toEqual({ otc: 2, rx: 1, deal: 1 });
    expect(filterHits(hits, 'all')).toBe(hits);
    expect(filterHits(hits, 'otc').map((item) => item.name)).toEqual(['Zinc', 'Calcium']);
    expect(filterHits(hits, 'rx').map((item) => item.name)).toEqual(['Aspirin']);
    expect(filterHits(hits, 'deal').map((item) => item.name)).toEqual(['Zinc']);
    expect(filterCounts([aspirin])).toEqual({ otc: 0, rx: 1, deal: 0 });
  });

  it('sorts by relevance, name, price, and discount', () => {
    expect(sortHits(hits, 'relevance')).toBe(hits);
    expect(sortHits(hits, 'name').map((item) => item.name)).toEqual(['Aspirin', 'Calcium', 'Zinc']);
    expect(sortHits(hits, 'priceAsc').map((item) => item.name)).toEqual([
      'Aspirin',
      'Calcium',
      'Zinc',
    ]);
    expect(sortHits(hits, 'priceDesc').map((item) => item.name)).toEqual([
      'Zinc',
      'Calcium',
      'Aspirin',
    ]);
    expect(sortHits(hits, 'discount').map((item) => item.name)).toEqual([
      'Zinc',
      'Calcium',
      'Aspirin',
    ]);
    const tied = [
      hit('Beta', { productId: 'B', price: 5 }),
      hit('Alpha', { productId: 'A', price: 5 }),
    ];
    const sameName = [hit('Same', { productId: 'B' }), hit('Same', { productId: 'A' })];
    expect(sortHits(tied, 'name').map((item) => item.productId)).toEqual(['A', 'B']);
    expect(sortHits(sameName, 'name').map((item) => item.productId)).toEqual(['A', 'B']);
    expect(sortHits(tied, 'priceAsc').map((item) => item.name)).toEqual(['Alpha', 'Beta']);
    expect(sortHits(tied, 'priceDesc').map((item) => item.name)).toEqual(['Alpha', 'Beta']);
    const sameOff = [
      hit('Beta', { onlineMrp: '20.00', onlinePrice: '10.00' }),
      hit('Alpha', { onlineMrp: '20.00', onlinePrice: '10.00' }),
    ];
    expect(sortHits(sameOff, 'discount').map((item) => item.name)).toEqual(['Alpha', 'Beta']);
  });
});
