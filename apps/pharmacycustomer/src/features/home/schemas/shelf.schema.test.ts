import { parsePharmacyShelf, parseStoreCoupons } from './shelf.schema';

const item = {
  productId: 'F1',
  name: ' Dolo ',
  displayName: null,
  image: ' ',
  rxRequired: false,
  pack: null,
  category: 'Fever & Pain',
  onlineMrp: '100.00',
  onlinePrice: '80.50',
};

describe('pharmacy shelf schema', () => {
  it('reads a shelf and the coupons a store accepts', () => {
    expect(
      parsePharmacyShelf({
        categories: [{ name: 'Fever & Pain', total: 0 }],
        items: [
          item,
          {
            ...item,
            productId: 'E1',
            name: null,
            displayName: ' Soap ',
            image: 'https://cdn.example/s.png',
            pack: ' 75 g ',
          },
        ],
        page: 2,
        size: 0,
        total: 0,
      }),
    ).toEqual({
      categories: [{ name: 'Fever & Pain', total: 0 }],
      items: [
        { ...item, name: 'Dolo', image: null },
        {
          ...item,
          productId: 'E1',
          name: null,
          displayName: 'Soap',
          image: 'https://cdn.example/s.png',
          pack: '75 g',
        },
      ],
      page: 2,
      size: 0,
      total: 0,
    });
    expect(
      parseStoreCoupons({
        coupons: [
          {
            id: 'c1',
            code: 'SAVE',
            title: '25% off',
            discountType: 'pct',
            discountValue: '25.00',
            extra: true,
          },
          {
            id: 'c2',
            code: 'FLAT',
            title: 'Flat 50',
            discountType: 'flat',
            discountValue: '50.00',
            banner: { contentType: 'image/png', url: '/pharmacies/p1/documents/coupon-abc' },
          },
          {
            id: 'c3',
            code: 'NONE',
            title: 'No art',
            discountType: 'flat',
            discountValue: '10.00',
            banner: null,
          },
        ],
      }),
    ).toEqual([
      {
        id: 'c1',
        code: 'SAVE',
        title: '25% off',
        discountType: 'pct',
        discountValue: '25.00',
        banner: null,
      },
      {
        id: 'c2',
        code: 'FLAT',
        title: 'Flat 50',
        discountType: 'flat',
        discountValue: '50.00',
        banner: { contentType: 'image/png', url: '/pharmacies/p1/documents/coupon-abc' },
      },
      {
        id: 'c3',
        code: 'NONE',
        title: 'No art',
        discountType: 'flat',
        discountValue: '10.00',
        banner: null,
      },
    ]);
  });

  it('rejects a shelf or coupon the app cannot read', () => {
    expect(() => parsePharmacyShelf(null)).toThrow('Pharmacy could not be read');
    expect(() => parsePharmacyShelf({ categories: [], items: 'nope' })).toThrow(
      'Pharmacy could not be read',
    );
    const { category: _category, image: _image, ...bare } = item;
    expect(
      parsePharmacyShelf({
        items: [bare],
        page: 1,
        size: 1,
        total: 1,
      }).items[0],
    ).toMatchObject({ category: 'Other', image: null });
    expect(() => parsePharmacyShelf({ categories: [null], items: [] })).toThrow(
      'Pharmacy could not be read',
    );
    expect(() => parsePharmacyShelf({ categories: [{ name: ' ', total: 1 }], items: [] })).toThrow(
      'Pharmacy could not be read',
    );
    expect(() =>
      parsePharmacyShelf({ categories: [{ name: 'Pain', total: -1 }], items: [] }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({ categories: [], items: [null], page: 1, size: 0, total: 0 }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({
        categories: [],
        items: [{ ...item, productId: ' ' }],
        page: 1,
        size: 0,
        total: 0,
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({
        categories: [],
        items: [{ ...item, category: '' }],
        page: 1,
        size: 0,
        total: 0,
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({
        categories: [],
        items: [{ ...item, rxRequired: 'no' }],
        page: 1,
        size: 0,
        total: 0,
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({
        categories: [],
        items: [{ ...item, name: 1 }],
        page: 1,
        size: 0,
        total: 0,
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({
        categories: [],
        items: [{ ...item, onlinePrice: '80' }],
        page: 1,
        size: 0,
        total: 0,
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({ categories: [], items: [], page: 0, size: 1, total: 0 }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parsePharmacyShelf({ categories: [], items: [], page: 1.5, size: 1, total: 0 }),
    ).toThrow('Pharmacy could not be read');
    expect(() => parseStoreCoupons(null)).toThrow('Pharmacy could not be read');
    expect(() => parseStoreCoupons({ coupons: [null] })).toThrow('Pharmacy could not be read');
    expect(() => parseStoreCoupons({ coupons: [{ id: '', code: 'A', title: 'B' }] })).toThrow(
      'Pharmacy could not be read',
    );
    expect(() =>
      parseStoreCoupons({
        coupons: [{ id: 'c', code: 'A', title: '   ', discountType: 'pct', discountValue: '1.00' }],
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() => parseStoreCoupons({ coupons: [{ id: 'c', code: ' ', title: 'B' }] })).toThrow(
      'Pharmacy could not be read',
    );
    expect(() => parseStoreCoupons({ coupons: [{ id: 'c', code: 'A', title: 1 }] })).toThrow(
      'Pharmacy could not be read',
    );
    expect(() =>
      parseStoreCoupons({
        coupons: [{ id: 'c', code: 'A', title: 'B', discountType: 'free', discountValue: '1.00' }],
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parseStoreCoupons({
        coupons: [{ id: 'c', code: 'A', title: 'B', discountType: 'flat', discountValue: '1' }],
      }),
    ).toThrow('Pharmacy could not be read');
    expect(() =>
      parseStoreCoupons({
        coupons: [
          {
            id: 'c',
            code: 'A',
            title: 'B',
            discountType: 'pct',
            discountValue: '1.00',
            banner: 'wide',
          },
        ],
      }),
    ).toThrow('Pharmacy could not be read');
    expect(
      parseStoreCoupons({
        coupons: [
          {
            id: 'c',
            code: 'A',
            title: 'B',
            discountType: 'pct',
            discountValue: '1.00',
            banner: { contentType: '', url: 'https://cdn.example/a.png' },
          },
          {
            id: 'd',
            code: 'C',
            title: 'D',
            discountType: 'pct',
            discountValue: '1.00',
            banner: { contentType: 'image/png', url: '' },
          },
        ],
      }),
    ).toEqual([
      {
        id: 'c',
        code: 'A',
        title: 'B',
        discountType: 'pct',
        discountValue: '1.00',
        banner: null,
      },
      {
        id: 'd',
        code: 'C',
        title: 'D',
        discountType: 'pct',
        discountValue: '1.00',
        banner: null,
      },
    ]);
  });
});
