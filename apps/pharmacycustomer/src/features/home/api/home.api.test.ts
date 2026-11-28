import type { AppSection, HomeCoupon, NearbyPharmacy } from '../types/home';
import { createHomeApi } from './home.api';

const section: AppSection = {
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
      images: [{ id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/pain.jpg' }],
    },
  ],
};

const coupon: HomeCoupon = {
  id: 'coupon-1',
  title: 'Flat 25% off',
  code: 'SAVE25',
  banner: { contentType: 'image/png', url: 'https://cdn.example/save.png' },
};

const pharmacy: NearbyPharmacy = {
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
  openingHours: [],
  closed: false,
  closesOn: '21:00',
  deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
  image: { url: 'https://cdn.example/apollo.png' },
  banner: { url: 'https://cdn.example/apollo-banner.png' },
  openAllHours: false,
};

function json(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('createHomeApi', () => {
  it('loads sections and nearby pharmacies with the customer token', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/customer/app-sections')) return json(200, { sections: [section] });
      if (url.endsWith('/api/v1/customer/wallet')) {
        return json(200, { balance: 15, referralCode: 'ABCD2345', referrerCode: null });
      }
      if (url.endsWith('/api/v1/coupons')) {
        return json(200, {
          coupons: [{ ...coupon, active: true, discountType: 'percent' }],
          page: 1,
          size: 25,
          total: 1,
        });
      }
      return json(200, { pharmacies: [pharmacy] });
    }) as jest.MockedFunction<typeof fetch>;
    const api = createHomeApi('http://127.0.0.1:8080', fetchImpl);

    await expect(api.listSections('token')).resolves.toEqual([section]);
    await expect(api.listNearby('token', 12.9716, 77.5946)).resolves.toEqual([pharmacy]);
    await expect(api.listCoupons('token')).resolves.toEqual([coupon]);
    await expect(api.readWallet('token')).resolves.toEqual({
      balance: 15,
      referralCode: 'ABCD2345',
      referrerCode: null,
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/customer/app-sections',
    );
    expect(String(fetchImpl.mock.calls[1]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/customer/pharmacies/nearby?latitude=12.9716&longitude=77.5946',
    );
    expect(String(fetchImpl.mock.calls[2]?.[0])).toBe('http://127.0.0.1:8080/api/v1/coupons');
    expect(String(fetchImpl.mock.calls[3]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/customer/wallet',
    );
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({
      method: 'GET',
      headers: { Authorization: 'Bearer token' },
    });
  });

  it('rejects a body the home feed cannot read', async () => {
    const fetchImpl = jest.fn(async (_input: RequestInfo | URL) =>
      json(200, {}),
    ) as jest.MockedFunction<typeof fetch>;
    const api = createHomeApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.listSections('token')).rejects.toThrow('Home could not be read');
    await expect(api.listNearby('token', 1, 2)).rejects.toThrow('Home could not be read');
    await expect(api.listCoupons('token')).rejects.toThrow('Home could not be read');
    await expect(api.readWallet('token')).rejects.toThrow('Home could not be read');
    await expect(api.shelf('token', { pharmacyId: 'p', query: '', rx: 'all', category: null, page: 1 })).rejects.toThrow(
      'Pharmacy could not be read',
    );
    await expect(api.storeCoupons('token', 'p')).rejects.toThrow('Pharmacy could not be read');
    await expect(api.readCart('token')).rejects.toThrow('Cart could not be read');
    await expect(api.applyCoupon('token', 'SAVE')).rejects.toThrow('Cart could not be read');
  });

  it('reads one pharmacy shelf and writes the cart', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/catalog')) {
        return json(200, {
          categories: [{ name: 'Fever & Pain', total: 1 }],
          items: [],
          page: 1,
          size: 0,
          total: 1,
        });
      }
      if (url.includes('/coupons')) {
        return json(200, {
          coupons: [{ id: 'c1', code: 'SAVE', title: 'Save', discountType: 'flat', discountValue: '50.00' }],
        });
      }
      if (url.endsWith('/api/v1/customer/cart/coupon')) {
        return json(200, {
          lines: [{}, {}],
          coupon: { code: ' SAVE ', problem: ' Order total is below the minimum ' },
        });
      }
      if (url.endsWith('/api/v1/customer/cart')) return json(200, { lines: [], coupon: null });
      return json(200, { lines: [], method: init?.method });
    }) as jest.MockedFunction<typeof fetch>;
    const api = createHomeApi('http://127.0.0.1:8080', fetchImpl);
    await expect(
      api.shelf('token', { pharmacyId: 'pharmacy 1', query: 'dolo', rx: 'otc', category: null, page: 1 }),
    ).resolves.toMatchObject({ total: 1 });
    await expect(api.storeCoupons('token', 'pharmacy 1')).resolves.toEqual([
      { id: 'c1', code: 'SAVE', title: 'Save', discountType: 'flat', discountValue: '50.00' },
    ]);
    await expect(api.readCart('token')).resolves.toEqual({ lineCount: 0, couponCode: null, couponProblem: null });
    await expect(api.saveLine('token', 'F1', 2)).resolves.toBeUndefined();
    await expect(api.applyCoupon('token', 'SAVE')).resolves.toEqual({
      lineCount: 2,
      couponCode: 'SAVE',
      couponProblem: 'Order total is below the minimum',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain('/api/v1/customer/pharmacies/pharmacy%201/catalog?');
    expect(fetchImpl.mock.calls[3]?.[1]).toMatchObject({ method: 'PUT' });
  });
});
