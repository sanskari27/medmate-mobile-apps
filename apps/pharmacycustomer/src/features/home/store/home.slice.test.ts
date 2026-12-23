import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import { addressFixture } from '../../../../test/address-fixture';
import {
  idleAuthApi,
  idleHomeApi,
  signedInState,
  signedOutState,
  testExtra,
} from '../../../../test/render';
import { initialAddressState } from '../../address/store/address.slice';
import { signOut, verifyOtp } from '../../auth/store/auth.slice';
import type { AppSection, HomeCoupon, NearbyPharmacy } from '../types/home';
import {
  applyPharmacyCoupon,
  initialHomeState,
  loadCheckoutOffers,
  loadHome,
  loadOffers,
  loadWallet,
  refreshNearby,
  savePharmacyLine,
} from './home.slice';
import { selectBasket } from '../../../store/selectors';
import { placeOrder, runCartAction } from './cart.thunks';
import { emptyCartDetail } from '../utils/cart-detail';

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
  image: null,
  banner: null,
  openAllHours: false,
  opensAt: null,
};

function readyAddress() {
  return {
    ...signedInState(),
    address: {
      ...initialAddressState,
      status: 'ready' as const,
      items: [
        addressFixture({ id: 'other', selected: false, latitude: 1, longitude: 2 }),
        addressFixture({ selected: true, latitude: 12.9716, longitude: 77.5946 }),
      ],
    },
  };
}

describe('home slice', () => {
  it('refreshes nearby pharmacies and keeps the list on a failure or a changed address', async () => {
    const listNearby = jest.fn(async () => [pharmacy]);
    const make = (state = readyAddress()) =>
      createAppStore(
        testExtra(
          idleAuthApi(),
          createMemorySessionStore(),
          undefined,
          idleHomeApi({ listNearby }),
        ),
        state,
      );
    const store = make();
    await store.dispatch(refreshNearby());
    expect(store.getState().home.pharmacies).toEqual([pharmacy]);

    listNearby.mockRejectedValueOnce(new Error('offline'));
    await store.dispatch(refreshNearby());
    expect(store.getState().home.pharmacies).toEqual([pharmacy]);

    let finish: (rows: NearbyPharmacy[]) => void = () => undefined;
    listNearby.mockImplementationOnce(
      () =>
        new Promise<NearbyPharmacy[]>((resolve) => {
          finish = resolve;
        }),
    );
    const pending = store.dispatch(refreshNearby());
    await store.dispatch(signOut());
    finish([pharmacy]);
    await pending;
    expect(store.getState().home.pharmacies).toEqual([]);

    listNearby.mockClear();
    const ready = readyAddress();
    await make({ ...ready, address: { ...ready.address, items: [] } }).dispatch(refreshNearby());
    await make({ ...ready, auth: { ...ready.auth, session: null } }).dispatch(refreshNearby());
    expect(listNearby).not.toHaveBeenCalled();
  });

  it('loads sections and pharmacies for the selected address', async () => {
    const listCoupons = jest.fn(async () => [coupon]);
    const storeCoupon = {
      id: 'store-1',
      code: 'MEDMATE25',
      title: '25% off health products',
      discountType: 'pct' as const,
      discountValue: '25.00',
    };
    const storeCoupons = jest.fn(async () => [storeCoupon]);
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => [section]),
      listNearby: jest.fn(async () => [pharmacy]),
      listCoupons,
      storeCoupons,
    });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      readyAddress(),
    );

    await store.dispatch(loadHome());
    expect(homeApi.listSections).toHaveBeenCalledWith('access');
    expect(homeApi.listNearby).toHaveBeenCalledWith('access', 12.9716, 77.5946);
    expect(listCoupons).toHaveBeenCalledWith('access');
    expect(storeCoupons).toHaveBeenCalledWith('access', pharmacy.pharmacyId);
    expect(store.getState().home).toEqual({
      status: 'ready',
      sections: [section],
      pharmacies: [pharmacy],
      coupons: [coupon],
      storeCoupons: [storeCoupon],
      balance: null,
      cart: emptyCartDetail,
      error: null,
    });
    listCoupons.mockRejectedValueOnce(new Error('forbidden'));
    storeCoupons.mockRejectedValueOnce(new Error('forbidden'));
    await store.dispatch(loadHome());
    expect(store.getState().home.status).toBe('ready');
    expect(store.getState().home.coupons).toEqual([]);
    expect(store.getState().home.storeCoupons).toEqual([]);

    await store.dispatch(verifyOtp('123456'));
    expect(store.getState().home).toEqual(initialHomeState);
    await store.dispatch(loadHome());
    await store.dispatch(signOut());
    expect(store.getState().home.status).toBe('idle');
  });

  it('keeps the failure when the feed or the session is missing', async () => {
    const failing = idleHomeApi({
      listSections: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, failing),
      readyAddress(),
    );
    await store.dispatch(loadHome());
    expect(store.getState().home).toMatchObject({ status: 'failed', error: 'offline' });

    failing.listSections = jest.fn(async () => [section]);
    await store.dispatch(loadHome());
    expect(store.getState().home.status).toBe('ready');
    expect(store.getState().home.error).toBeNull();

    store.dispatch(loadHome.rejected(new Error('x'), 'req', undefined));
    expect(store.getState().home.error).toBe('Something went wrong');

    const signedOut = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedOutState(),
    );
    await signedOut.dispatch(loadHome());
    expect(signedOut.getState().home.error).toBe('Sign in is required');

    const unselected = createAppStore(testExtra(idleAuthApi(), createMemorySessionStore()), {
      ...signedInState(),
      address: {
        ...initialAddressState,
        items: [addressFixture({ selected: false })],
      },
    });
    await unselected.dispatch(loadHome());
    expect(unselected.getState().home.error).toBe('A delivery address is required');
  });

  it('saves a cart line and removes it when qty reaches zero', async () => {
    const homeApi = idleHomeApi();
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      readyAddress(),
    );
    await store.dispatch(savePharmacyLine({ productId: 'P1', qty: 2 }));
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'P1', 2);
    expect(selectBasket(store.getState())).toEqual({ P1: 2 });
    await store.dispatch(savePharmacyLine({ productId: 'P1', qty: 0 }));
    expect(homeApi.removeLine).toHaveBeenCalledWith('access', 'P1');
    expect(selectBasket(store.getState())).toEqual({});
    await store.dispatch(savePharmacyLine({ productId: 'P1', qty: 1 }));
    await store.dispatch(placeOrder('10.00'));
    expect(selectBasket(store.getState())).toEqual({});
    await store.dispatch(runCartAction({ kind: 'load' }));
    expect(selectBasket(store.getState())).toEqual({ P1: 1 });
  });

  it('loads offers for a signed-in shopper and rejects when signed out', async () => {
    const homeApi = idleHomeApi({
      readCart: jest.fn(async () => ({ lineCount: 0, couponCode: null, couponProblem: null })),
      listNearby: jest.fn(async () => [pharmacy]),
      storeCoupons: jest.fn(async () => [
        {
          id: 'c1',
          code: 'SAVE',
          title: 'Save',
          discountType: 'pct' as const,
          discountValue: '10.00',
        },
      ]),
      applyCoupon: jest.fn(async () => ({ lineCount: 1, couponCode: 'SAVE', couponProblem: null })),
    });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      readyAddress(),
    );
    const board = await store.dispatch(loadOffers());
    expect(loadOffers.fulfilled.match(board)).toBe(true);
    if (loadOffers.fulfilled.match(board)) {
      expect(board.payload.coupons).toHaveLength(1);
      expect(board.payload.addressed).toBe(true);
    }
    const applied = await store.dispatch(applyPharmacyCoupon('SAVE'));
    expect(applyPharmacyCoupon.fulfilled.match(applied)).toBe(true);

    const signedOut = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedOutState(),
    );
    const rejected = await signedOut.dispatch(loadOffers());
    expect(loadOffers.rejected.match(rejected)).toBe(true);
  });

  it('loads checkout coupons for the selected pharmacies only', async () => {
    const storeCoupons = jest.fn(async (_token: string, pharmacyId: string) => [
      {
        id: pharmacyId,
        code: pharmacyId,
        title: pharmacyId,
        discountType: 'flat' as const,
        discountValue: '10.00',
      },
    ]);
    const homeApi = idleHomeApi({ storeCoupons });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      readyAddress(),
    );
    const loaded = await store.dispatch(loadCheckoutOffers(['ph-1']));
    expect(loadCheckoutOffers.fulfilled.match(loaded)).toBe(true);
    if (loadCheckoutOffers.fulfilled.match(loaded)) {
      expect(loaded.payload.map((coupon) => coupon.code)).toEqual(['ph-1']);
    }
    expect(storeCoupons).toHaveBeenCalledWith('access', 'ph-1');

    const empty = await store.dispatch(loadCheckoutOffers([]));
    expect(loadCheckoutOffers.fulfilled.match(empty) && empty.payload).toEqual([]);

    storeCoupons.mockRejectedValue(new Error('down'));
    const failed = await store.dispatch(loadCheckoutOffers(['ph-1']));
    expect(loadCheckoutOffers.fulfilled.match(failed) && failed.payload).toEqual([]);

    const signedOut = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedOutState(),
    );
    const anonymous = await signedOut.dispatch(loadCheckoutOffers(['ph-1']));
    expect(loadCheckoutOffers.fulfilled.match(anonymous) && anonymous.payload).toEqual([]);
  });

  it('stores the wallet balance and clears it when the read fails', async () => {
    const readWallet = jest.fn(async () => ({
      balance: 15,
      referralCode: 'ABCD2345',
      referrerCode: null,
    }));
    const homeApi = idleHomeApi({ readWallet });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      readyAddress(),
    );

    await store.dispatch(loadWallet());
    expect(readWallet).toHaveBeenCalledWith('access');
    expect(store.getState().home.balance).toBe(15);
    await store.dispatch(loadHome());
    expect(store.getState().home.balance).toBe(15);

    readWallet.mockRejectedValueOnce(new Error('forbidden'));
    await store.dispatch(loadWallet());
    expect(store.getState().home.balance).toBeNull();

    const signedOut = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedOutState(),
    );
    await signedOut.dispatch(loadWallet());
    expect(signedOut.getState().home.balance).toBeNull();
  });
});
