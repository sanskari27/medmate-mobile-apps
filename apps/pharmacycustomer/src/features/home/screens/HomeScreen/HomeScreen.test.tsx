import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import {
  idleHomeApi,
  orderListPayload,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import { sessionFixture } from '../../../../../test/session-fixture';
import { initialAddressState } from '../../../address/store/address.slice';
import { deliverTo, labelHome } from '../../../address/utils/copy';
import type { RootState } from '../../../../store/root.reducer';
import type { AppSection, HomeCoupon, NearbyPharmacy } from '../../types/home';
import type { HomeStatus } from '../../store/home.slice';
import type { CustomerOrder, CustomerOrderList } from '../../types/order-detail';
import { emptyCartDetail } from '../../utils/cart-detail';
import {
  chooseAddress,
  categoryChipLabel,
  deliveryLine,
  deliveryMinutes,
  homeFailed,
  homeLoading,
  notDeliveringAction,
  notDeliveringTitle,
  offersRailEmpty,
  offersRailTitle,
  orderAgainAccent,
  pausedTitle,
  orderAgainMyOrders,
  orderAgainReorder,
  orderAgainTitle,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesTitle,
  profileLabel,
  seeAllOffers,
  seeAllPharmacies,
  placeSummary,
  profileMark,
  rupee,
  searchAddLabel,
  searchLabel,
  searchUpload,
  walletAction,
  sourceAction,
  sourceTitle,
  tryAgain,
} from '../../utils/copy';
import { couponOffLabel } from '../../utils/offers';
import { openProductLabel } from '../../utils/product';
import {
  failureCopy,
  headerEmail,
  homeBody,
  HomeScreen,
  openAccount,
  openCategory,
  openOffers,
  openOrders,
  openPharmacy,
  openPharmacies,
  openProduct,
  openRequests,
  openSearch,
} from './HomeScreen';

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

const priorOrder: CustomerOrder = {
  id: 'ord-1',
  status: 'DELIVERED',
  statusNote: null,
  paymentMethod: 'COD',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: null,
  lines: [
    {
      pharmacyId: 'pharmacy-1',
      productId: 'moov',
      name: 'Moov Cool Therapy Gel',
      image: 'https://cdn.example/moov.png',
      qty: 1,
      unitPrice: '38.00',
      lineTotal: '38.00',
      requiresPrescription: false,
    },
  ],
  pharmacies: [],
  address: null,
  deliveryInstructions: null,
  eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
  reward: { earned: 0, walletBalance: 0 },
  currency: 'INR',
  merchandise: '38.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '0.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '38.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: null,
};

function withAddress(selected = true): RootState {
  return {
    ...signedInState(),
    address: {
      ...initialAddressState,
      status: 'ready',
      items: [addressFixture({ selected, label: 'home' })],
    },
  };
}

/** Calls the newest listener on the AppState mock that the React Native preset installs. */
function changeAppState(state: AppStateStatus) {
  const calls = jest.mocked(AppState.addEventListener).mock.calls;
  (calls[calls.length - 1][1] as (state: AppStateStatus) => void)(state);
}

describe('HomeScreen', () => {
  it('maps the feed phase and the failure copy', () => {
    const statuses: HomeStatus[] = ['idle', 'loading', 'ready', 'failed'];
    expect(statuses.map((status) => homeBody(false, status))).toEqual([
      'idle',
      'idle',
      'idle',
      'idle',
    ]);
    expect(homeBody(true, 'failed')).toBe('failed');
    expect(homeBody(true, 'ready')).toBe('ready');
    expect(homeBody(true, 'idle')).toBe('loading');
    expect(homeBody(true, 'loading')).toBe('loading');
    expect(failureCopy(null)).toBe(homeFailed);
    expect(failureCopy('offline')).toBe('offline');
    expect(headerEmail(null)).toBeNull();
    const named = sessionFixture();
    expect(headerEmail(named)).toBeNull();
    named.account.email = 'ada@medmate.in';
    expect(headerEmail(named)).toBe('ada@medmate.in');
    const dispatch = jest.fn();
    openPharmacies({ getParent: () => undefined });
    openPharmacies({ getParent: () => ({ dispatch }) });
    openSearch({ getParent: () => undefined });
    openSearch({ getParent: () => ({ dispatch }) });
    openSearch({ getParent: () => ({ dispatch }) }, 'Telma');
    openRequests({ getParent: () => undefined });
    openRequests({ getParent: () => ({ dispatch }) });
    openCategory({ getParent: () => undefined }, 'Pain');
    openCategory({ getParent: () => ({ dispatch }) }, 'Pain');
    openPharmacy({ getParent: () => undefined }, 'pharmacy-1');
    openPharmacy({ getParent: () => ({ dispatch }) }, 'pharmacy-1');
    openAccount({ getParent: () => undefined });
    openAccount({ getParent: () => ({ dispatch }) });
    openOffers({ getParent: () => undefined });
    openOffers({ getParent: () => ({ dispatch }) });
    openOrders({ getParent: () => undefined });
    openOrders({ getParent: () => ({ dispatch }) });
    openProduct({ getParent: () => undefined }, 'moov');
    openProduct({ getParent: () => ({ dispatch }) }, 'moov');
    expect(dispatch).toHaveBeenCalledTimes(10);
    const opened = dispatch.mock.calls[2]?.[0] as {
      payload?: { name?: string; params?: { query?: string } };
    };
    expect(opened.payload?.name).toBe('Search');
    expect(opened.payload?.params?.query).toBe('Telma');
    const requested = dispatch.mock.calls[3]?.[0] as { payload?: { name?: string } };
    expect(requested.payload?.name).toBe('MedicineRequests');
    const listed = dispatch.mock.calls[4]?.[0] as {
      payload?: { name?: string; params?: { category?: string } };
    };
    expect(listed.payload?.name).toBe('CategoryListing');
    expect(listed.payload?.params?.category).toBe('Pain');
  });

  it('shows the header and opens the address picker before a delivery address is chosen', async () => {
    const homeApi = idleHomeApi();
    const onAddress = jest.fn();
    const view = renderWithStore(<HomeScreen onAddress={onAddress} />, {
      homeApi,
      preloadedState: signedInState(),
    });
    expect(view.getByText(deliveryLine(null))).toBeTruthy();
    expect(await view.findByText(rupee(0))).toBeTruthy();
    fireEvent.press(view.getByLabelText(walletAction(0)));
    expect(view.getByText(profileMark)).toBeTruthy();
    expect(view.getByText(sourceTitle)).toBeTruthy();
    expect(view.getByText(placeSummary(chooseAddress, ''))).toBeTruthy();
    expect(view.queryByLabelText(homeLoading)).toBeNull();
    expect(view.queryByText(pharmaciesTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(chooseAddress));
    expect(onAddress).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(sourceAction));
    fireEvent.press(view.getByLabelText(searchLabel));
    fireEvent.press(view.getByLabelText(searchUpload));
    fireEvent.press(view.getByLabelText(profileLabel));
    expect(homeApi.listSections).not.toHaveBeenCalled();
    expect(homeApi.readWallet).toHaveBeenCalledWith('access');
  });

  it('shows category tiles and pharmacies for the selected address', async () => {
    let releaseSections: (sections: AppSection[]) => void = () => undefined;
    let releasePharmacies: (pharmacies: NearbyPharmacy[]) => void = () => undefined;
    const sections = new Promise<AppSection[]>((resolve) => {
      releaseSections = resolve;
    });
    const pharmacies = new Promise<NearbyPharmacy[]>((resolve) => {
      releasePharmacies = resolve;
    });
    const storeCoupon = {
      id: 'store-1',
      code: 'MEDMATE25',
      title: '25% off health products on your first order',
      discountType: 'pct' as const,
      discountValue: '25.00',
    };
    const homeApi = idleHomeApi({
      listSections: jest.fn(() => sections),
      listNearby: jest.fn(() => pharmacies),
      listCoupons: jest.fn(async () => [coupon]),
      storeCoupons: jest.fn(async () => [storeCoupon]),
      listOrders: jest.fn(async () => orderListPayload([priorOrder])),
      saveLine: jest.fn(async () => undefined),
    });
    const onCategory = jest.fn();
    const onPharmacy = jest.fn();
    const onOffers = jest.fn();
    const onOrders = jest.fn();
    const onProduct = jest.fn();
    const onCart = jest.fn();
    const onAddress = jest.fn();
    const view = renderWithStore(
      <HomeScreen
        onCategory={onCategory}
        onPharmacy={onPharmacy}
        onOffers={onOffers}
        onOrders={onOrders}
        onProduct={onProduct}
        onCart={onCart}
        onAddress={onAddress}
      />,
      {
        homeApi,
        preloadedState: withAddress(),
      },
    );
    expect(view.getByLabelText(deliverTo(labelHome))).toBeTruthy();
    expect(view.getByText(placeSummary(labelHome, 'Flat 302, Sri Sai Residency'))).toBeTruthy();
    expect(view.getByLabelText(homeLoading)).toBeTruthy();

    releaseSections([section]);
    releasePharmacies([pharmacy]);
    expect(await view.findByLabelText('Pain')).toBeTruthy();
    expect(view.getByText(deliveryLine(deliveryMinutes(pharmacy.distanceKm)))).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryChipLabel('Pain')));
    expect(onCategory).toHaveBeenCalledWith('Pain');
    onCategory.mockClear();
    expect(view.getByLabelText(coupon.title)).toBeTruthy();
    fireEvent.press(view.getByLabelText(coupon.title));
    expect(onOffers).toHaveBeenCalledTimes(1);
    expect(await view.findByText(orderAgainAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(`${orderAgainMyOrders}. ${orderAgainTitle}`));
    expect(onOrders).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(openProductLabel('Moov Cool Therapy Gel')));
    expect(onProduct).toHaveBeenCalledWith('moov');
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov Cool Therapy Gel')));
    await waitFor(() => expect(homeApi.saveLine).toHaveBeenCalledWith('access', 'moov', 1));
    fireEvent.press(view.getByLabelText(`${orderAgainReorder}. Adds 1 item to your basket`));
    await waitFor(() => expect(onCart).toHaveBeenCalledTimes(1));
    expect(homeApi.saveLine).toHaveBeenCalledWith('access', 'moov', 1);
    expect(view.getByText(offersRailTitle)).toBeTruthy();
    expect(
      view.getByLabelText(
        `${couponOffLabel(storeCoupon)}. ${storeCoupon.code}. ${storeCoupon.title}`,
      ),
    ).toBeTruthy();
    fireEvent.press(view.getByLabelText(`${seeAllOffers}. ${offersRailTitle}`));
    expect(onOffers).toHaveBeenCalledTimes(2);
    expect(view.getByLabelText('Apollo')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Pain'));
    expect(onCategory).toHaveBeenCalledWith('Pain');
    fireEvent.press(view.getByLabelText('Apollo'));
    expect(onPharmacy).toHaveBeenCalledWith(pharmacy.pharmacyId);
    fireEvent.press(view.getByLabelText(deliverTo(labelHome)));
    expect(onAddress).toHaveBeenCalledTimes(1);
  });

  it('hides order again when the order list fails', async () => {
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => [section]),
      listNearby: jest.fn(async () => [pharmacy]),
      listOrders: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    expect(await view.findByLabelText('Apollo')).toBeTruthy();
    expect(view.queryByText(orderAgainAccent)).toBeNull();
  });

  it('ignores a late order list after unmount', async () => {
    let release: (list: CustomerOrderList) => void = () => undefined;
    const listOrders = jest.fn(
      () =>
        new Promise<CustomerOrderList>((resolve) => {
          release = resolve;
        }),
    );
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => [section]),
      listNearby: jest.fn(async () => [pharmacy]),
      listOrders,
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    expect(await view.findByLabelText('Apollo')).toBeTruthy();
    view.unmount();
    release(orderListPayload([priorOrder]));
    await waitFor(() => expect(listOrders).toHaveBeenCalled());
  });

  it('ignores a failed add, skips a failed reorder line, and opens cart', async () => {
    const onCart = jest.fn();
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => []),
      listNearby: jest.fn(async () => [pharmacy]),
      listOrders: jest.fn(async () =>
        orderListPayload([
          {
            ...priorOrder,
            lines: [
              ...priorOrder.lines,
              {
                pharmacyId: 'pharmacy-1',
                productId: 'dolo',
                name: 'Dolo 650',
                image: null,
                qty: 2,
                unitPrice: '30.00',
                lineTotal: '60.00',
                requiresPrescription: false,
              },
            ],
          },
        ]),
      ),
      saveLine: jest
        .fn()
        .mockRejectedValueOnce(new Error('add failed'))
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('skip'))
        .mockResolvedValueOnce(undefined),
    });
    const view = renderWithStore(<HomeScreen onCart={onCart} />, {
      homeApi,
      preloadedState: withAddress(),
    });
    expect(await view.findByText(orderAgainAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov Cool Therapy Gel')));
    await waitFor(() => expect(homeApi.saveLine).toHaveBeenCalledTimes(1));
    expect(view.queryByLabelText('-')).toBeNull();
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov Cool Therapy Gel')));
    await waitFor(() => expect(view.getByLabelText('-')).toBeTruthy());
    fireEvent.press(view.getByLabelText(`${orderAgainReorder}. Adds 3 items to your basket`));
    await waitFor(() => expect(onCart).toHaveBeenCalledTimes(1));
    expect(homeApi.saveLine).toHaveBeenCalledWith('access', 'dolo', 2);
  });

  it('clears an order again line when qty reaches zero', async () => {
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => []),
      listNearby: jest.fn(async () => [pharmacy]),
      listOrders: jest.fn(async () => orderListPayload([priorOrder])),
      saveLine: jest.fn(async () => undefined),
      removeLine: jest.fn(async () => emptyCartDetail),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    expect(await view.findByText(orderAgainAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov Cool Therapy Gel')));
    await waitFor(() => expect(view.getByLabelText('-')).toBeTruthy());
    fireEvent.press(view.getByLabelText('-'));
    await waitFor(() => expect(homeApi.removeLine).toHaveBeenCalledWith('access', 'moov'));
    await waitFor(() =>
      expect(view.getByLabelText(searchAddLabel('Moov Cool Therapy Gel'))).toBeTruthy(),
    );
  });

  it('retries a failed load and shows the pharmacy rail', async () => {
    const homeApi = idleHomeApi({
      listSections: jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]),
      listNearby: jest.fn(async () => [pharmacy]),
    });
    const view = renderWithStore(<HomeScreen />, {
      homeApi,
      preloadedState: withAddress(),
    });
    expect(await view.findByText('offline')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(pharmaciesTitle)).toBeTruthy();
    expect(view.getByText(pharmaciesAccent)).toBeTruthy();
    expect(view.getByLabelText('Apollo')).toBeTruthy();
    expect(view.getByText(offersRailTitle)).toBeTruthy();
    expect(view.getByText(offersRailEmpty)).toBeTruthy();
    fireEvent.press(view.getByLabelText(seeAllPharmacies));
    expect(view.queryByLabelText('Pain')).toBeNull();
  });

  it.each([
    ['the address is not delivered to when no pharmacy is nearby', notDeliveringTitle, []],
    [
      'nearby pharmacies are not taking orders when all are paused',
      pausedTitle,
      [{ ...pharmacy, acceptOnlineOrders: false }],
    ],
  ])('says %s', async (_case, title, nearby) => {
    const onAddress = jest.fn();
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => [section]),
      listNearby: jest.fn(async () => nearby),
    });
    const view = renderWithStore(<HomeScreen onAddress={onAddress} />, {
      homeApi,
      preloadedState: withAddress(),
    });
    expect(view.queryByText(title)).toBeNull();
    expect(await view.findByText(title)).toBeTruthy();
    expect(view.getByLabelText(deliverTo(labelHome))).toBeTruthy();
    expect(view.queryByLabelText(searchLabel)).toBeNull();
    expect(view.queryByLabelText('Pain')).toBeNull();
    fireEvent.press(view.getByLabelText(notDeliveringAction));
    expect(onAddress).toHaveBeenCalledTimes(1);
  });

  it('keeps Home when the only nearby pharmacy is closed', async () => {
    const homeApi = idleHomeApi({
      listNearby: jest.fn(async () => [{ ...pharmacy, closed: true }]),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    expect(await view.findByLabelText('Apollo')).toBeTruthy();
    expect(view.queryByText(notDeliveringTitle)).toBeNull();
  });

  it('reads the pharmacies again when the app returns to the foreground', async () => {
    const homeApi = idleHomeApi({
      listNearby: jest.fn().mockResolvedValueOnce([pharmacy]).mockResolvedValueOnce([]),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    expect(await view.findByLabelText('Apollo')).toBeTruthy();
    act(() => changeAppState('background'));
    expect(homeApi.listNearby).toHaveBeenCalledTimes(1);
    act(() => changeAppState('active'));
    expect(await view.findByText(notDeliveringTitle)).toBeTruthy();
  });

  it('does nothing when a pharmacy card has no opener', async () => {
    const homeApi = idleHomeApi({
      listSections: jest.fn(async () => []),
      listNearby: jest.fn(async () => [pharmacy]),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: withAddress() });
    fireEvent.press(await view.findByLabelText('Apollo'));
    expect(view.queryByLabelText(pharmaciesEmpty)).toBeNull();
  });

  it('shows the profile initial from the account email and the wallet balance', async () => {
    const state = signedInState();
    const session = sessionFixture();
    session.account.email = 'ada@medmate.in';
    state.auth.session = session;
    const homeApi = idleHomeApi({
      readWallet: jest.fn(async () => ({
        balance: 15,
        referralCode: 'ABCD2345',
        referrerCode: 'FRIEND',
      })),
    });
    const view = renderWithStore(<HomeScreen />, { homeApi, preloadedState: state });
    expect(view.getByText('A')).toBeTruthy();
    expect(await view.findByText(rupee(15))).toBeTruthy();
  });
});
