import type { PharmacyShelf, ShelfItem, ShelfRequest } from '../types/shelf';
import {
  failureNotice,
  basketTotal,
  categoryLine,
  collectShelfCategory,
  filterShelf,
  itemTitle,
  shelfDiscount,
  shelfPath,
  shelfSections,
} from './shelf';

const fever: ShelfItem = {
  productId: 'F1',
  name: 'Dolo',
  displayName: ' Dolo 650 ',
  image: null,
  rxRequired: false,
  pack: '15 tablets',
  category: 'Fever & Pain',
  onlineMrp: '100.00',
  onlinePrice: '80.00',
};

const everyday: ShelfItem = {
  ...fever,
  productId: 'E1',
  name: null,
  displayName: null,
  category: 'Everyday essentials',
  onlineMrp: '10.00',
  onlinePrice: '10.00',
};

const prescribed: ShelfItem = {
  ...fever,
  productId: 'R1',
  name: 'Telma',
  displayName: 'Telma',
  rxRequired: true,
};

const shelf: PharmacyShelf = {
  categories: [
    { name: 'Everyday essentials', total: 1 },
    { name: 'Fever & Pain', total: 2 },
    { name: 'Other', total: 0 },
  ],
  items: [everyday, fever, prescribed],
  page: 1,
  size: 2,
  total: 3,
};

const request = (overrides: Partial<ShelfRequest> = {}): ShelfRequest => ({
  pharmacyId: 'pharmacy 1',
  query: '  ',
  rx: 'all',
  category: null,
  page: 1,
  ...overrides,
});

describe('pharmacy shelf helpers', () => {
  it('builds the shelf path and groups the preview', () => {
    expect(shelfPath(request())).toBe(
      '/api/v1/customer/pharmacies/pharmacy%201/catalog?page=1&size=100',
    );
    expect(shelfPath(request({ query: ' dolo ', rx: 'otc' }))).toBe(
      '/api/v1/customer/pharmacies/pharmacy%201/catalog?page=1&size=100',
    );
    expect(shelfPath(request({ rx: 'required', category: 'Fever & Pain', page: 2 }))).toContain(
      'page=2',
    );
    expect(shelfPath(request({ rx: 'required', category: 'Fever & Pain', page: 2 }))).toContain(
      'size=100',
    );
    expect(
      filterShelf(shelf, request({ query: 'dolo', rx: 'otc', category: 'Fever & Pain' })).items,
    ).toEqual([fever]);
    expect(filterShelf(shelf, request({ rx: 'required' })).items).toEqual([prescribed]);
    expect(filterShelf(shelf, request({ rx: 'otc' })).items).toEqual([everyday, fever]);
    expect(filterShelf(shelf, request({ category: 'Other' })).items).toEqual([]);
    expect(filterShelf(shelf, request({ query: 'zzz' })).items).toEqual([]);
    expect(categoryLine([])).toBeNull();
    expect(categoryLine(['Other'])).toBeNull();
    expect(categoryLine(['Everyday essentials', ' Other '])).toBe('Everyday essentials');
    expect(shelfSections(shelf, {}).map((section) => section.name)).toEqual([
      'Fever & Pain',
      'Everyday essentials',
      'Other',
    ]);
    expect(shelfSections(shelf, {})[0]?.items).toEqual([fever, prescribed]);
    expect(shelfSections(shelf, { 'Fever & Pain': [] })[0]?.items).toEqual([]);
    expect(
      shelfSections(
        {
          ...shelf,
          categories: [
            { name: 'Baby care', total: 4 },
            { name: 'Everyday essentials', total: 4 },
            { name: 'Fever & Pain', total: 9 },
          ],
        },
        {},
      ).map((section) => section.name),
    ).toEqual(['Fever & Pain', 'Baby care', 'Everyday essentials']);
    expect(itemTitle(fever)).toBe('Dolo 650');
    expect(itemTitle({ ...fever, displayName: ' ', name: ' Dolo ' })).toBe('Dolo');
    expect(itemTitle({ ...fever, displayName: null, name: null })).toBe('Medicine');
    expect(shelfDiscount(fever)).toBe(20);
    expect(shelfDiscount(everyday)).toBeNull();
    expect(shelfDiscount({ ...fever, onlineMrp: 'nope' })).toBeNull();
    expect(shelfDiscount({ ...fever, onlinePrice: 'nope' })).toBeNull();
    expect(shelfDiscount({ ...fever, onlinePrice: '100.00' })).toBeNull();
    expect(shelfDiscount({ ...fever, onlineMrp: '0.00', onlinePrice: '0.00' })).toBeNull();
    expect(failureNotice('offline')).toBe('offline');
    expect(failureNotice('')).toBe('Something went wrong');
    expect(failureNotice(null)).toBe('Something went wrong');
    expect(
      basketTotal([fever, everyday, { ...fever, productId: 'BAD', onlinePrice: 'nope' }], {
        F1: 2,
        E1: 0,
        BAD: 1,
        GONE: 1,
      }),
    ).toBe(160);
  });

  it('collects every page of one category', async () => {
    const pages = [{ ...shelf, items: [fever], total: 2 }];
    await expect(
      collectShelfCategory(async (page) => pages[page - 1] ?? { ...shelf, items: [], total: 2 }),
    ).resolves.toEqual([fever]);
    await expect(
      collectShelfCategory(async (page) =>
        page === 1
          ? { ...shelf, items: [fever], total: 2 }
          : { ...shelf, items: [{ ...fever, productId: 'F2' }], total: 2 },
      ),
    ).resolves.toEqual([fever, { ...fever, productId: 'F2' }]);
    await expect(collectShelfCategory(async () => null)).resolves.toBeNull();
    await expect(
      collectShelfCategory(async () => ({ ...shelf, items: [], total: 0 })),
    ).resolves.toEqual([]);
  });
});
