import { parseAppSections, parseCoupons, parseNearbyPharmacies, parseWallet } from './home.schema';

const rejected = 'Home could not be read';

function category(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'category-1',
    category: 'Pain',
    position: 0,
    images: [{ id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' }],
    ...overrides,
  };
}

function section(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'section-1',
    title: 'Health and wellness',
    position: 0,
    image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
    banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
    categories: [category()],
    ...overrides,
  };
}

function pharmacy(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    pharmacyId: 'pharmacy-1',
    name: 'Apollo',
    address: '12 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    latitude: 12.97,
    longitude: 77.59,
    distanceKm: 1.2,
    acceptOnlineOrders: true,
    licenceNumber: 'KA-BLR-20B-12345',
    pharmacistName: 'Asha Rao',
    openingHours: [{ day: 'monday', closed: false, opensAt: '09:00', closesAt: '21:00' }],
    closed: false,
    closesOn: '21:00',
    deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
    image: { url: 'https://cdn.example/apollo.png' },
    banner: { url: 'https://cdn.example/apollo-banner.png' },
    openAllHours: false,
    opensAt: null,
    ...overrides,
  };
}

describe('home schema', () => {
  it('reads category tiles and nearby pharmacies', () => {
    expect(
      parseAppSections({
        sections: [
          section(),
          section({
            id: 'section-2',
            title: 'Personal and family care',
            position: 2,
            categories: [
              category({ id: 'category-2', category: 'Skin Care', position: 1 }),
              category(),
            ],
          }),
        ],
      }),
    ).toEqual([
      {
        id: 'section-1',
        title: 'Health and wellness',
        position: 0,
        image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
        banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
        categories: [
          {
            id: 'category-1',
            category: 'Pain',
            position: 0,
            images: [
              { id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
            ],
          },
        ],
      },
      {
        id: 'section-2',
        title: 'Personal and family care',
        position: 2,
        image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
        banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
        categories: [
          {
            id: 'category-2',
            category: 'Skin Care',
            position: 1,
            images: [
              { id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
            ],
          },
          {
            id: 'category-1',
            category: 'Pain',
            position: 0,
            images: [
              { id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
            ],
          },
        ],
      },
    ]);
    expect(
      parseNearbyPharmacies({
        pharmacies: [
          pharmacy(),
          pharmacy({
            pharmacyId: 'pharmacy-2',
            name: null,
            address: '',
            city: null,
            state: null,
            pincode: null,
            latitude: 0,
            longitude: 0,
            distanceKm: 0,
            acceptOnlineOrders: false,
            licenceNumber: null,
            pharmacistName: null,
            openingHours: [{ day: 'sunday', closed: true, opensAt: null, closesAt: null }],
            closed: true,
            closesOn: null,
            deliveryCharge: { amount: '20.00', distanceKm: 0 },
            image: null,
            banner: null,
            openAllHours: true,
            opensAt: null,
          }),
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        pharmacyId: 'pharmacy-1',
        name: 'Apollo',
        distanceKm: 1.2,
        acceptOnlineOrders: true,
        licenceNumber: 'KA-BLR-20B-12345',
        pharmacistName: 'Asha Rao',
        closesOn: '21:00',
        deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
        image: { url: 'https://cdn.example/apollo.png' },
        banner: { url: 'https://cdn.example/apollo-banner.png' },
        openAllHours: false,
        opensAt: null,
      }),
      expect.objectContaining({
        pharmacyId: 'pharmacy-2',
        name: null,
        address: '',
        city: null,
        distanceKm: 0,
        acceptOnlineOrders: false,
        licenceNumber: null,
        pharmacistName: null,
        openingHours: [{ day: 'sunday', closed: true, opensAt: null, closesAt: null }],
        closed: true,
        closesOn: null,
        deliveryCharge: { amount: '20.00', distanceKm: 0 },
        image: null,
        banner: null,
        openAllHours: true,
        opensAt: null,
      }),
    ]);
  });

  it('rejects a payload that is not the home feed', () => {
    expect(() => parseAppSections(null)).toThrow(rejected);
    expect(() => parseAppSections([])).toThrow(rejected);
    expect(() => parseAppSections({})).toThrow(rejected);
    expect(() => parseAppSections({ sections: [null] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ id: '' })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ title: 1 })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ title: '' })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ position: '1' })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ position: 1.5 })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ position: -1 })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ image: null })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ banner: null })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ categories: null })] })).toThrow(rejected);
    expect(() => parseAppSections({ sections: [section({ categories: [null] })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseAppSections({ sections: [section({ categories: [category({ id: '' })] })] }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({ sections: [section({ categories: [category({ category: 1 })] })] }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({ sections: [section({ categories: [category({ position: -1 })] })] }),
    ).toThrow(rejected);
    expect(
      parseAppSections({ sections: [section({ categories: [category({ images: [] })] })] }),
    ).toEqual([
      {
        id: 'section-1',
        title: 'Health and wellness',
        position: 0,
        image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
        banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
        categories: [{ id: 'category-1', category: 'Pain', position: 0, images: [] }],
      },
    ]);
    expect(() =>
      parseAppSections({ sections: [section({ categories: [category({ images: [null] })] })] }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({ sections: [section({ categories: [category({ images: 'nope' })] })] }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({
        sections: [
          section({
            categories: [
              category({
                images: [{ id: '', contentType: 'image/jpeg', url: 'https://cdn.example/a.jpg' }],
              }),
            ],
          }),
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({
        sections: [section({ image: { contentType: '', url: 'https://cdn.example/a.jpg' } })],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({ sections: [section({ image: { contentType: 'image/jpeg', url: '' } })] }),
    ).toThrow(rejected);
    expect(() =>
      parseAppSections({
        sections: [section({ banner: { contentType: 'image/webp', url: '' } })],
      }),
    ).toThrow(rejected);
    expect(
      parseAppSections({
        sections: [
          {
            id: 'section-1',
            title: 'Seasonal',
            position: 0,
            published: true,
            categories: [
              {
                id: 'category-1',
                name: 'Pain',
                position: 0,
                images: [{ id: 'image-1', url: 'https://cdn.example/pain.jpg' }],
              },
            ],
          },
        ],
      }),
    ).toEqual([
      {
        id: 'section-1',
        title: 'Seasonal',
        position: 0,
        image: { contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
        banner: { contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
        categories: [
          {
            id: 'category-1',
            category: 'Pain',
            position: 0,
            images: [
              { id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' },
            ],
          },
        ],
      },
    ]);
    expect(
      parseAppSections({
        sections: [{ id: 'section-1', title: 'Seasonal', position: 0, categories: [] }],
      }),
    ).toEqual([
      {
        id: 'section-1',
        title: 'Seasonal',
        position: 0,
        image: { contentType: 'image/jpeg', url: '' },
        banner: { contentType: 'image/jpeg', url: '' },
        categories: [],
      },
    ]);
    expect(parseAppSections({ sections: [section({ categories: [] })] })).toEqual([
      {
        id: 'section-1',
        title: 'Health and wellness',
        position: 0,
        image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
        banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
        categories: [],
      },
    ]);

    expect(() => parseNearbyPharmacies(null)).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: 'nope' })).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [null] })).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ pharmacyId: 1 })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ name: 1 })] })).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ latitude: '12' })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseNearbyPharmacies({ pharmacies: [pharmacy({ distanceKm: Number.NaN })] }),
    ).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ distanceKm: 'far' })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseNearbyPharmacies({ pharmacies: [pharmacy({ acceptOnlineOrders: 'yes' })] }),
    ).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ licenceNumber: 1 })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ pharmacistName: 1 })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ openingHours: null })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseNearbyPharmacies({ pharmacies: [pharmacy({ openingHours: [null] })] }),
    ).toThrow(rejected);
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [
          pharmacy({
            openingHours: [{ day: '', closed: false, opensAt: '09:00', closesAt: '21:00' }],
          }),
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [
          pharmacy({
            openingHours: [{ day: 'monday', closed: 'no', opensAt: null, closesAt: null }],
          }),
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [
          pharmacy({
            openingHours: [{ day: 'monday', closed: false, opensAt: 9, closesAt: '21:00' }],
          }),
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [
          pharmacy({
            openingHours: [{ day: 'monday', closed: false, opensAt: '09:00', closesAt: 9 }],
          }),
        ],
      }),
    ).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ closed: 'no' })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ closesOn: '9pm' })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ closesOn: 21 })] })).toThrow(
      rejected,
    );
    expect(
      parseNearbyPharmacies({ pharmacies: [pharmacy({ deliveryCharge: null })] })[0]
        ?.deliveryCharge,
    ).toBeNull();
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ deliveryCharge: 1 })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [pharmacy({ deliveryCharge: { amount: '', distanceKm: 1 } })],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseNearbyPharmacies({
        pharmacies: [pharmacy({ deliveryCharge: { amount: '0.00', distanceKm: Number.NaN } })],
      }),
    ).toThrow(rejected);
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ image: 'logo' })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ banner: 'wide' })] })).toThrow(
      rejected,
    );
    expect(() => parseNearbyPharmacies({ pharmacies: [pharmacy({ image: { url: '' } })] })).toThrow(
      rejected,
    );
    expect(() =>
      parseNearbyPharmacies({ pharmacies: [pharmacy({ openAllHours: 'yes' })] }),
    ).toThrow(rejected);
    expect(
      parseNearbyPharmacies({
        pharmacies: [
          {
            pharmacyId: 'pharmacy-1',
            name: 'Apollo',
            address: '12 MG Road',
            city: 'Bengaluru',
            latitude: 12.97,
            longitude: 77.59,
            distanceKm: '1.234',
          },
        ],
      }),
    ).toEqual([
      {
        pharmacyId: 'pharmacy-1',
        name: 'Apollo',
        address: '12 MG Road',
        city: 'Bengaluru',
        state: null,
        pincode: null,
        latitude: 12.97,
        longitude: 77.59,
        distanceKm: 1.234,
        acceptOnlineOrders: true,
        licenceNumber: null,
        pharmacistName: null,
        openingHours: [],
        closed: false,
        closesOn: null,
        deliveryCharge: null,
        image: null,
        banner: null,
        openAllHours: false,
        opensAt: null,
      },
    ]);

    expect(
      parseCoupons({
        coupons: [
          {
            id: 'coupon-1',
            title: 'Flat 25% off',
            code: 'SAVE25',
            active: true,
            banner: { contentType: 'image/png', url: 'https://cdn.example/save.png' },
          },
          {
            id: 'coupon-2',
            title: 'Paused',
            code: 'OFF',
            active: false,
            banner: { contentType: 'image/png', url: 'https://cdn.example/off.png' },
          },
        ],
      }),
    ).toEqual([
      {
        id: 'coupon-1',
        title: 'Flat 25% off',
        code: 'SAVE25',
        banner: { contentType: 'image/png', url: 'https://cdn.example/save.png' },
      },
    ]);
    expect(() => parseCoupons(null)).toThrow(rejected);
    expect(() => parseCoupons({ coupons: 'nope' })).toThrow(rejected);
    expect(() => parseCoupons({ coupons: [null] })).toThrow(rejected);
    expect(() => parseCoupons({ coupons: [{ active: 'yes' }] })).toThrow(rejected);
    expect(() =>
      parseCoupons({
        coupons: [
          {
            id: '',
            title: 'Flat 25% off',
            code: 'SAVE25',
            active: true,
            banner: { contentType: 'image/png', url: 'https://cdn.example/save.png' },
          },
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseCoupons({
        coupons: [
          {
            id: 'coupon-1',
            title: 'Flat 25% off',
            code: 'SAVE25',
            active: true,
            banner: null,
          },
        ],
      }),
    ).toThrow(rejected);
    expect(() =>
      parseCoupons({
        coupons: [
          {
            id: 'coupon-1',
            title: 'Flat 25% off',
            code: 'SAVE25',
            active: true,
            banner: { contentType: 'image/png', url: '' },
          },
        ],
      }),
    ).toThrow(rejected);

    expect(
      parseWallet({ wallet: { balance: 15, referralCode: 'ABCD2345', referrerCode: 'FRIEND' } }),
    ).toEqual({
      balance: 15,
      referralCode: 'ABCD2345',
      referrerCode: 'FRIEND',
    });
    expect(
      parseWallet({ wallet: { balance: 0, referralCode: 'ABCD2345', referrerCode: null } }),
    ).toEqual({
      balance: 0,
      referralCode: 'ABCD2345',
      referrerCode: null,
    });
    expect(() => parseWallet(null)).toThrow(rejected);
    expect(() =>
      parseWallet({ balance: 15, referralCode: 'ABCD2345', referrerCode: null }),
    ).toThrow(rejected);
    expect(() =>
      parseWallet({ wallet: { balance: '15', referralCode: 'ABCD2345', referrerCode: null } }),
    ).toThrow(rejected);
    expect(() =>
      parseWallet({ wallet: { balance: 1.5, referralCode: 'ABCD2345', referrerCode: null } }),
    ).toThrow(rejected);
    expect(() =>
      parseWallet({ wallet: { balance: 15, referralCode: '', referrerCode: null } }),
    ).toThrow(rejected);
    expect(() =>
      parseWallet({ wallet: { balance: 15, referralCode: 'ABCD2345', referrerCode: 1 } }),
    ).toThrow(rejected);
  });
});
