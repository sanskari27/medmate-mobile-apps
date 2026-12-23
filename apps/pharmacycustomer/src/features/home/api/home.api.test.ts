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
  opensAt: null,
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
        return json(200, { wallet: { balance: 15, referralCode: 'ABCD2345', referrerCode: null } });
      }
      if (url.endsWith('/coupons')) {
        return json(200, {
          coupons: [
            {
              id: coupon.id,
              code: coupon.code,
              title: coupon.title,
              discountType: 'pct',
              discountValue: '25.00',
              banner: coupon.banner,
            },
          ],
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
      'http://127.0.0.1:8080/api/v1/customer/pharmacies/nearby',
    );
    expect(String(fetchImpl.mock.calls[2]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/customer/pharmacies/nearby',
    );
    expect(String(fetchImpl.mock.calls[3]?.[0])).toBe(
      'http://127.0.0.1:8080/api/v1/customer/pharmacies/pharmacy-1/coupons',
    );
    expect(String(fetchImpl.mock.calls[4]?.[0])).toBe(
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
    await expect(
      api.shelf('token', { pharmacyId: 'p', query: '', rx: 'all', category: null, page: 1 }),
    ).rejects.toThrow('Pharmacy could not be read');
    await expect(api.storeCoupons('token', 'p')).rejects.toThrow('Pharmacy could not be read');
    await expect(api.readCart('token')).rejects.toThrow('Cart could not be read');
    await expect(api.applyCoupon('token', 'SAVE')).rejects.toThrow('Cart could not be read');
  });

  it('roots a relative coupon banner and skips a missing one', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/coupons')) {
        return json(200, {
          coupons: [
            {
              id: 'coupon-1',
              code: 'SAVE25',
              title: 'Flat 25% off',
              discountType: 'pct',
              discountValue: '25.00',
              banner: {
                contentType: 'image/png',
                url: '/pharmacies/pharmacy-1/documents/coupon-abc',
              },
            },
            {
              id: 'coupon-2',
              code: 'FLAT50',
              title: 'Flat 50',
              discountType: 'flat',
              discountValue: '50.00',
            },
          ],
        });
      }
      return json(200, { pharmacies: [pharmacy] });
    }) as jest.MockedFunction<typeof fetch>;
    const rooted = [
      {
        id: 'coupon-1',
        title: 'Flat 25% off',
        code: 'SAVE25',
        banner: {
          contentType: 'image/png',
          url: 'http://127.0.0.1:8080/pharmacies/pharmacy-1/documents/coupon-abc',
        },
      },
      {
        id: 'coupon-2',
        title: 'Flat 50',
        code: 'FLAT50',
        banner: { contentType: 'image/jpeg', url: '' },
      },
    ];
    await expect(
      createHomeApi('http://127.0.0.1:8080/', fetchImpl).listCoupons('token'),
    ).resolves.toEqual(rooted);
    await expect(
      createHomeApi('http://127.0.0.1:8080', fetchImpl).listCoupons('token'),
    ).resolves.toEqual(rooted);
  });

  it('reads one pharmacy shelf and writes the cart', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/catalog')) {
        return json(200, {
          items: [],
          page: 1,
          size: 100,
          total: 0,
        });
      }
      if (url.includes('/coupons')) {
        return json(200, {
          coupons: [
            { id: 'c1', code: 'SAVE', title: 'Save', discountType: 'flat', discountValue: '50.00' },
          ],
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
      api.shelf('token', {
        pharmacyId: 'pharmacy 1',
        query: 'dolo',
        rx: 'otc',
        category: null,
        page: 1,
      }),
    ).resolves.toMatchObject({ total: 0 });
    await expect(api.storeCoupons('token', 'pharmacy 1')).resolves.toEqual([
      {
        id: 'c1',
        code: 'SAVE',
        title: 'Save',
        discountType: 'flat',
        discountValue: '50.00',
        banner: null,
      },
    ]);
    await expect(api.readCart('token')).resolves.toEqual({
      lineCount: 0,
      couponCode: null,
      couponProblem: null,
    });
    await expect(api.applyCoupon('token', 'SAVE')).resolves.toEqual({
      lineCount: 2,
      couponCode: 'SAVE',
      couponProblem: 'Order total is below the minimum',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain(
      '/api/v1/customer/pharmacies/pharmacy%201/catalog?page=1&size=100',
    );
    const paged = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const page = url.includes('page=2') ? 2 : 1;
      return json(200, {
        items: [
          {
            productId: page === 1 ? 'P1' : 'P2',
            name: 'Dolo',
            displayName: 'Dolo',
            rxRequired: false,
            pack: null,
            onlineMrp: '10.00',
            onlinePrice: '10.00',
          },
        ],
        page,
        size: 100,
        total: 2,
      });
    }) as jest.MockedFunction<typeof fetch>;
    await expect(
      createHomeApi('http://127.0.0.1:8080', paged).shelf('token', {
        pharmacyId: 'pharmacy-1',
        query: '',
        rx: 'all',
        category: null,
        page: 1,
      }),
    ).resolves.toMatchObject({ total: 2 });
    expect(paged).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[3]?.[1]).toMatchObject({ method: 'PUT' });
  });

  it('mutates the cart detail and checks out', async () => {
    const detail = {
      lines: [
        {
          productId: 'P1',
          name: 'Moov',
          image: 'https://cdn.example/moov.png',
          qty: 1,
          assignedPharmacyId: 'ph-1',
          onlineMrp: '100.00',
          onlinePrice: '80.00',
          lineTotal: '80.00',
          available: true,
          requiresPrescription: false,
          alternatives: [],
        },
      ],
      stacks: [
        {
          rank: 1,
          pharmacyCount: 1,
          estimatedTotal: '95.00',
          selected: true,
          pharmacies: [
            {
              pharmacyId: 'ph-1',
              name: 'HealthFirst',
              distanceKm: 1,
              assignedProductIds: ['P1'],
              merchandise: '80.00',
              deliveryCharge: { amount: '0.00', distanceKm: 1 },
              discount: '0.00',
              problem: null,
              payable: '95.00',
            },
          ],
        },
      ],
      unfulfillableItems: [],
      pharmacies: [],
      coupon: null,
      prescription: { required: false, items: [] },
      totals: {
        currency: 'INR',
        merchandise: '80.00',
        delivery: '0.00',
        discount: '0.00',
        taxTotal: '0.00',
        platformFee: '10.00',
        handlingFee: '5.00',
        codFee: '0.00',
        instantFee: '0.00',
        payable: '95.00',
      },
      paymentMethods: [{ type: 'COD', enabled: true, reason: null }],
      deliveryTypes: [{ type: 'STANDARD', enabled: true, fee: '0.00', reason: null }],
      selectionSource: 'recommended',
      notice: null,
      checkoutAllowed: true,
      checkoutBlockers: [],
      paymentMethod: 'COD',
      deliveryType: 'STANDARD',
      prescriptionUploadId: null,
    };
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/checkout') || url.includes('/orders/ord-1') || url.endsWith('/orders')) {
        const order = {
          id: 'ord-1',
          status: 'CONFIRMATION_PENDING',
          statusNote: null,
          paymentMethod: 'COD',
          deliveryType: 'STANDARD',
          couponCode: null,
          prescriptionUploadId: null,
          lines: [],
          pharmacies: [],
          address: null,
          deliveryInstructions: null,
          eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
          reward: { earned: 15, walletBalance: 15 },
          currency: 'INR',
          merchandise: '95.00',
          delivery: '0.00',
          discount: '0.00',
          taxTotal: '0.00',
          platformFee: '0.00',
          handlingFee: '0.00',
          codFee: '0.00',
          instantFee: '0.00',
          payable: '95.00',
          createdAt: '2026-10-30T10:42:00Z',
          updatedAt: '2026-10-30T10:42:00Z',
          events: [],
          payment: null,
        };
        if (url.endsWith('/orders') && !url.includes('/orders/'))
          return json(200, {
            orders: [order],
            stats: { orders: 1, active: 1, spentOnDelivered: '0.00' },
          });
        return json(200, order);
      }
      if (url.includes('/cart')) return json(200, detail);
      return json(200, { method: init?.method });
    }) as jest.MockedFunction<typeof fetch>;
    const api = createHomeApi('http://127.0.0.1:8080', fetchImpl);

    await expect(api.readCartDetail('token')).resolves.toMatchObject({
      totals: { payable: '95.00' },
    });
    await expect(api.updateLine('token', 'P1', 2)).resolves.toMatchObject({
      lines: [{ productId: 'P1' }],
    });
    await expect(api.removeLine('token', 'P1')).resolves.toMatchObject({ checkoutAllowed: true });
    await expect(api.choosePharmacies('token', ['ph-1'])).resolves.toMatchObject({
      stacks: [{ selected: true }],
    });
    await expect(api.setDeliveryType('token', 'STANDARD')).resolves.toMatchObject({
      deliveryType: 'STANDARD',
    });
    await expect(api.setPaymentMethod('token', 'COD')).resolves.toMatchObject({
      paymentMethod: 'COD',
    });
    await expect(api.applyCartCoupon('token', 'SAVE')).resolves.toMatchObject({ couponCode: null });
    await expect(api.clearCoupon('token')).resolves.toMatchObject({ couponCode: null });
    await expect(api.attachPrescription('token', 'rx-1')).resolves.toMatchObject({
      prescriptionUploadId: null,
    });
    await expect(api.checkout('token', '95.00')).resolves.toMatchObject({
      id: 'ord-1',
      status: 'CONFIRMATION_PENDING',
      payable: '95.00',
      reward: { earned: 15 },
    });
    expect(fetchImpl.mock.lastCall?.[1]?.body).toBe(JSON.stringify({ expectedPayable: '95.00' }));
    await expect(api.listOrders('token')).resolves.toMatchObject({
      orders: [{ id: 'ord-1' }],
      stats: { orders: 1, active: 1, spentOnDelivered: '0.00' },
    });
    await expect(api.getOrder('token', 'ord-1')).resolves.toMatchObject({ id: 'ord-1' });
    await expect(api.cancelOrder('token', 'ord-1')).resolves.toMatchObject({ id: 'ord-1' });
    expect(
      fetchImpl.mock.calls.some((call) => String(call[0]).endsWith('/orders/ord-1/cancel')),
    ).toBe(true);
    await expect(api.confirmPayment('token', 'ord-1')).resolves.toMatchObject({ id: 'ord-1' });
    await expect(api.reopenPayment('token', 'ord-1')).resolves.toMatchObject({ id: 'ord-1' });
    const checkout = fetchImpl.mock.calls.find((call) => String(call[0]).endsWith('/checkout'));
    expect(checkout).toBeDefined();
    expect(checkout?.[1]?.headers).toMatchObject({
      'Idempotency-Key': expect.stringMatching(/^req-/),
    });
    expect(fetchImpl.mock.calls.some((call) => String(call[0]).endsWith('/payment/confirm'))).toBe(
      true,
    );
    expect(
      fetchImpl.mock.calls.some(
        (call) => String(call[0]).endsWith('/payment') && !String(call[0]).endsWith('/confirm'),
      ),
    ).toBe(true);
  });
});
