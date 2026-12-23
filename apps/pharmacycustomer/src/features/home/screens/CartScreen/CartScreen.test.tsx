import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { addressFixture } from '../../../../../test/address-fixture';
import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialAddressState } from '../../../address/store/address.slice';
import type { HomeApi } from '../../api/home.api';
import type { CartDetail } from '../../types/cart-detail';
import type { StoreCoupon } from '../../types/shelf';
import { emptyCartDetail } from '../../utils/cart-detail';
import {
  cartAddItems,
  cartBrowse,
  cartCashOnDelivery,
  cartChangeAddress,
  cartChargesMean,
  cartClearCoupon,
  cartEmptyTitle,
  cartFailed,
  cartInstant,
  cartLoading,
  cartNoAddress,
  cartPharmacyClosed,
  cartPlaceOrder,
  cartRxPendingPlaceHint,
  cartScheduled,
  cartSpeedHint,
  cartSelectRx,
  cartUnfulfillable,
  cartUploadRx,
  cartUploadRxPrompt,
  cartViewAllOffers,
  checkoutTitle,
  notDeliveringAction,
  notDeliveringTitle,
  paymentMissingSession,
  tryAgain,
} from '../../utils/copy';
import { CartScreen, failureMessage } from './CartScreen';
import { cartBack } from '../../utils/copy';

jest.mock('../../../prescriptions/api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(() => ({
    list: jest.fn(async () => []),
  })),
}));

const Root = createNativeStackNavigator();

function Start({ route }: { route: { params?: { screen?: string } } }) {
  const navigation = useNavigation<{ navigate(name: string): void }>();
  return (
    <>
      <Text onPress={() => navigation.navigate('Cart')}>open cart</Text>
      {route.params?.screen === 'Pharmacies' ? <Stub label="pharmacies-screen" /> : null}
    </>
  );
}

function Stub({ label }: { label: string }) {
  return <Text>{label}</Text>;
}

function detail(overrides: Partial<CartDetail> = {}): CartDetail {
  return {
    ...emptyCartDetail,
    lines: [
      {
        productId: 'P1',
        name: 'Moov Cool Therapy Gel',
        image: 'https://cdn.example/moov.png',
        qty: 2,
        assignedPharmacyId: 'ph-1',
        onlineMrp: '100.00',
        onlinePrice: '80.00',
        lineTotal: '160.00',
        available: true,
        requiresPrescription: false,
      },
      {
        productId: 'P2',
        name: 'Telma-H',
        image: null,
        qty: 1,
        assignedPharmacyId: 'ph-1',
        onlineMrp: '200.00',
        onlinePrice: '200.00',
        lineTotal: '200.00',
        available: true,
        requiresPrescription: true,
      },
    ],
    stacks: [
      {
        rank: 1,
        pharmacyCount: 1,
        estimatedTotal: '375.00',
        selected: true,
        pharmacies: [
          {
            pharmacyId: 'ph-1',
            name: 'HealthFirst Chemist',
            distanceKm: 1.2,
            deliveryAmount: '0.00',
            payable: '375.00',
            problem: null,
          },
        ],
      },
      {
        rank: 2,
        pharmacyCount: 2,
        estimatedTotal: '400.00',
        selected: false,
        pharmacies: [
          {
            pharmacyId: 'ph-2',
            name: 'Sri Sai',
            distanceKm: null,
            deliveryAmount: '20.00',
            payable: '200.00',
            problem: null,
          },
          {
            pharmacyId: 'ph-3',
            name: 'Lakshmi',
            distanceKm: null,
            deliveryAmount: '20.00',
            payable: '200.00',
            problem: null,
          },
        ],
      },
      {
        rank: 3,
        pharmacyCount: 1,
        estimatedTotal: '410.00',
        selected: false,
        pharmacies: [
          {
            pharmacyId: 'ph-4',
            name: 'Third Chemist',
            distanceKm: 5,
            deliveryAmount: '20.00',
            payable: '410.00',
            problem: null,
          },
        ],
      },
    ],
    unfulfillableItems: ['Rare drug'],
    couponCode: 'SAVE25',
    couponProblem: 'Almost',
    prescription: { required: true, statuses: ['NOT_UPLOADED'] },
    totals: {
      merchandise: '360.00',
      delivery: '20.00',
      discount: '25.00',
      taxTotal: '1.00',
      platformFee: '10.00',
      handlingFee: '5.00',
      codFee: '2.00',
      instantFee: '25.00',
      payable: '398.00',
    },
    paymentMethods: [
      { type: 'COD', enabled: true, reason: null },
      { type: 'UPI', enabled: false, reason: 'COMING_SOON' },
      { type: 'CARD', enabled: false, reason: 'COMING_SOON' },
    ],
    deliveryTypes: [
      { type: 'STANDARD', enabled: true, fee: '0.00', reason: null },
      { type: 'INSTANT', enabled: true, fee: '25.00', reason: null },
    ],
    checkoutAllowed: false,
    checkoutBlockers: ['SELECT_PAYMENT_METHOD', 'SELECT_DELIVERY_TYPE', 'PRESCRIPTION_REQUIRED'],
    paymentMethod: null,
    deliveryType: null,
    prescriptionUploadId: null,
    ...overrides,
  };
}

function coupon(id: string, code: string): StoreCoupon {
  return { id, code, title: code, discountType: 'pct', discountValue: '10.00' };
}

function renderCart(homeApi: Partial<HomeApi>, addressed = true, homeCoupons: StoreCoupon[] = []) {
  const state = signedInState();
  state.home = { ...state.home, storeCoupons: homeCoupons };
  state.address = {
    ...initialAddressState,
    status: 'ready',
    items: addressed ? [addressFixture({ selected: true, riderNote: 'Gate 2' })] : [],
  };
  const view = renderWithStore(
    <NavigationContainer>
      <Root.Navigator>
        <Root.Screen name="Tabs" component={Start} />
        <Root.Screen name="Cart" component={CartScreen} />
        <Root.Screen name="OrderPlaced">{() => <Stub label="order-screen" />}</Root.Screen>
        <Root.Screen name="Payment">{() => <Stub label="payment-screen" />}</Root.Screen>
        <Root.Screen name="Help">{() => <Stub label="help-screen" />}</Root.Screen>
        <Root.Screen name="Search">{() => <Stub label="search-screen" />}</Root.Screen>
        <Root.Screen name="Product">{() => <Stub label="product-screen" />}</Root.Screen>
        <Root.Screen name="Offers">{() => <Stub label="offers-screen" />}</Root.Screen>
        <Root.Screen name="UploadPrescription">{() => <Stub label="rx-screen" />}</Root.Screen>
      </Root.Navigator>
    </NavigationContainer>,
    { homeApi: idleHomeApi(homeApi), preloadedState: state },
  );
  fireEvent.press(view.getByText('open cart'));
  return view;
}

/** Calls the newest listener on the AppState mock that the React Native preset installs. */
function changeAppState(state: AppStateStatus) {
  const calls = jest.mocked(AppState.addEventListener).mock.calls;
  (calls[calls.length - 1][1] as (state: AppStateStatus) => void)(state);
}

describe('CartScreen', () => {
  it('shows an empty cart and opens pharmacies', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => emptyCartDetail),
    });
    expect(await view.findByText(checkoutTitle)).toBeTruthy();
    expect(await view.findByText(cartEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartBrowse));
    expect(await view.findByText('pharmacies-screen')).toBeTruthy();
  });

  it('shows a failed load and retries', async () => {
    const readCartDetail = jest
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce(emptyCartDetail);
    const view = renderCart({ readCartDetail });
    expect(await view.findByText('down')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(cartEmptyTitle)).toBeTruthy();
  });

  it('renders a full cart and opens the product', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail()),
    });
    expect(await view.findByText('Moov Cool Therapy Gel')).toBeTruthy();
    expect(view.getByText('Telma-H')).toBeTruthy();
    expect(view.queryByText(cartLoading)).toBeNull();
    fireEvent.press(view.getByLabelText('Open Moov Cool Therapy Gel'));
    expect(await view.findByText('product-screen')).toBeTruthy();
  });

  it('opens help from a loaded cart', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail()),
    });
    expect(await view.findByText('Moov Cool Therapy Gel')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Help'));
    expect(await view.findByText('help-screen')).toBeTruthy();
  });

  it('keeps Place order disabled while blocked and opens search', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail({ couponCode: null, couponProblem: null })),
    });
    expect(await view.findByText('Moov Cool Therapy Gel')).toBeTruthy();
    expect(view.getByLabelText(cartPlaceOrder).props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(view.getByLabelText(cartAddItems));
    expect(await view.findByText('search-screen')).toBeTruthy();
  });

  it('selects stack, delivery, payment, clears coupon, and folds charges', async () => {
    const board = detail();
    const choosePharmacies = jest.fn(async () => board);
    const setDeliveryType = jest.fn(async () => board);
    const setPaymentMethod = jest.fn(async () => board);
    const clearCoupon = jest.fn(async () => board);
    const view = renderCart({
      readCartDetail: jest.fn(async () => board),
      choosePharmacies,
      setDeliveryType,
      setPaymentMethod,
      clearCoupon,
    });
    await view.findByText('Moov Cool Therapy Gel');

    fireEvent.press(view.getByLabelText('Sri Sai + Lakshmi'));
    await waitFor(() => expect(choosePharmacies).toHaveBeenCalledWith('access', ['ph-2', 'ph-3']));
    expect(view.getByText(cartSpeedHint)).toBeTruthy();
    await waitFor(() =>
      expect(view.getByLabelText(cartScheduled).props.accessibilityState?.disabled).not.toBe(true),
    );

    fireEvent.press(view.getByLabelText(cartScheduled));
    await waitFor(() => expect(setDeliveryType).toHaveBeenCalledWith('access', 'STANDARD'));
    await waitFor(() =>
      expect(view.getByLabelText(cartInstant).props.accessibilityState?.disabled).not.toBe(true),
    );

    fireEvent.press(view.getByLabelText(cartInstant));
    await waitFor(() => expect(setDeliveryType).toHaveBeenCalledWith('access', 'INSTANT'));
    await waitFor(() =>
      expect(view.getByLabelText(cartCashOnDelivery).props.accessibilityState?.disabled).not.toBe(
        true,
      ),
    );

    fireEvent.press(view.getByLabelText(cartCashOnDelivery));
    await waitFor(() => expect(setPaymentMethod).toHaveBeenCalledWith('access', 'COD'));
    await waitFor(() =>
      expect(view.getByLabelText(cartClearCoupon).props.accessibilityState?.disabled).not.toBe(
        true,
      ),
    );

    fireEvent.press(view.getByLabelText(cartClearCoupon));
    await waitFor(() => expect(clearCoupon).toHaveBeenCalled());

    fireEvent.press(view.getByLabelText(cartChargesMean));
    expect(view.getByText(/Delivery follows distance/)).toBeTruthy();

    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartUploadRx));
    expect(await view.findByText('rx-screen')).toBeTruthy();
  });

  it('attaches a verified prescription from the cart dialog', async () => {
    const { createPrescriptionApi } = jest.requireMock(
      '../../../prescriptions/api/prescription.api',
    ) as { createPrescriptionApi: jest.Mock };
    const attachPrescription = jest.fn(async () =>
      detail({
        prescriptionUploadId: 'rx-ok',
        checkoutBlockers: ['SELECT_PAYMENT_METHOD', 'SELECT_DELIVERY_TYPE'],
      }),
    );
    createPrescriptionApi.mockReturnValue({
      list: jest.fn(async () => [
        {
          id: 'rx-ok',
          customerPhone: '+919800000000',
          fileName: 'verified-rx.pdf',
          contentType: 'application/pdf',
          status: 'approved',
          createdAt: '2026-11-20T10:00:00Z',
          reviewedAt: '2026-11-20T12:00:00Z',
        },
      ]),
    });
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail()),
      attachPrescription,
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    fireEvent.press(await view.findByLabelText('verified-rx.pdf'));
    await waitFor(() => expect(attachPrescription).toHaveBeenCalledWith('access', 'rx-ok'));
  });

  it('opens offers when no coupon is applied', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          couponCode: null,
          couponProblem: null,
          prescriptionUploadId: 'rx-ready',
          paymentMethod: 'UPI',
        }),
      ),
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getAllByLabelText(cartViewAllOffers)[0]!);
    expect(await view.findByText('offers-screen')).toBeTruthy();
  });

  it('shows coupons for the selected pharmacy and reloads when the stack changes', async () => {
    const current = detail({ couponCode: null, couponProblem: null });
    const switched = detail({
      couponCode: null,
      couponProblem: null,
      stacks: current.stacks.map((stack) => ({ ...stack, selected: stack.rank === 2 })),
    });
    const storeCoupons = jest.fn(async (_token: string, pharmacyId: string) => {
      if (pharmacyId === 'ph-1') return [coupon('c1', 'ONLY1')];
      if (pharmacyId === 'ph-2') return [coupon('c2', 'ONLY2')];
      if (pharmacyId === 'ph-3') return [coupon('c3', 'ONLY3')];
      return [coupon('c4', 'ONLY4')];
    });
    const view = renderCart(
      {
        readCartDetail: jest.fn(async () => current),
        choosePharmacies: jest.fn(async () => switched),
        storeCoupons,
      },
      true,
      [coupon('home', 'FROMHOME')],
    );
    expect(await view.findByText('ONLY1')).toBeTruthy();
    expect(view.queryByText('ONLY2')).toBeNull();
    expect(view.queryByText('ONLY4')).toBeNull();
    expect(view.queryByText('FROMHOME')).toBeNull();
    expect(storeCoupons).toHaveBeenCalledWith('access', 'ph-1');
    expect(storeCoupons).not.toHaveBeenCalledWith('access', 'ph-4');

    fireEvent.press(view.getByLabelText('Sri Sai + Lakshmi'));
    expect(await view.findByText('ONLY2')).toBeTruthy();
    expect(view.getByText('ONLY3')).toBeTruthy();
    expect(view.queryByText('ONLY1')).toBeNull();
  });

  it('ignores a coupon list that arrives after the pharmacy changes', async () => {
    let release: (coupons: StoreCoupon[]) => void = () => undefined;
    const current = detail({ couponCode: null, couponProblem: null });
    const switched = detail({
      couponCode: null,
      couponProblem: null,
      stacks: current.stacks.map((stack) => ({ ...stack, selected: stack.rank === 2 })),
    });
    const storeCoupons = jest.fn((_token: string, pharmacyId: string) => {
      if (pharmacyId === 'ph-1') {
        return new Promise<StoreCoupon[]>((resolve) => {
          release = resolve;
        });
      }
      if (pharmacyId === 'ph-2') return Promise.resolve([coupon('c2', 'ONLY2')]);
      return Promise.resolve<StoreCoupon[]>([]);
    });
    const view = renderCart({
      readCartDetail: jest.fn(async () => current),
      choosePharmacies: jest.fn(async () => switched),
      storeCoupons,
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getByLabelText('Sri Sai + Lakshmi'));
    expect(await view.findByText('ONLY2')).toBeTruthy();
    await act(async () => {
      release([coupon('c1', 'ONLY1')]);
    });
    expect(view.queryByText('ONLY1')).toBeNull();
    expect(view.getByText('ONLY2')).toBeTruthy();
  });

  it('applies a coupon ticket from the offers rail', async () => {
    const board = detail({ couponCode: null, couponProblem: null });
    const applyCartCoupon = jest.fn(async () =>
      detail({ couponCode: 'MEDMATE25', couponProblem: null }),
    );
    const storeCoupons = jest.fn(async () => [
      {
        id: 'c1',
        code: 'MEDMATE25',
        title: '25% off',
        discountType: 'pct' as const,
        discountValue: '25.00',
      },
    ]);
    const view = renderCart({
      readCartDetail: jest.fn(async () => board),
      applyCartCoupon,
      listNearby: jest.fn(async () => [
        {
          pharmacyId: 'ph-1',
          name: 'HealthFirst',
          address: 'FC Road',
          city: 'Pune',
          state: 'MH',
          pincode: '411001',
          latitude: 18.5,
          longitude: 73.8,
          distanceKm: 1,
          acceptOnlineOrders: true,
          licenceNumber: null,
          pharmacistName: null,
          openingHours: [],
          closed: false,
          closesOn: null,
          deliveryCharge: { amount: '0.00', distanceKm: 1 },
          image: null,
          banner: null,
          openAllHours: false,
          opensAt: null,
        },
      ]),
      storeCoupons,
    });
    expect(await view.findByText('MEDMATE25')).toBeTruthy();
    expect(storeCoupons).toHaveBeenCalled();
    fireEvent.press(view.getByLabelText(/MEDMATE25/));
    await waitFor(() => expect(applyCartCoupon).toHaveBeenCalledWith('access', 'MEDMATE25'));
  });

  it('opens offers from the empty coupon row', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail({ couponCode: null, couponProblem: null })),
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getAllByLabelText(cartViewAllOffers)[1]!);
    expect(await view.findByText('offers-screen')).toBeTruthy();
  });

  it('goes back and words a failure', async () => {
    const view = renderCart({});
    expect(await view.findByText(cartEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartBack));
    expect(view.queryByText(cartEmptyTitle)).toBeNull();
    expect(failureMessage(undefined)).toBe(cartFailed);
    expect(failureMessage('x')).toBe('x');
  });

  it('changes qty', async () => {
    const board = detail();
    const updateLine = jest.fn(async () => board);
    const view = renderCart({
      readCartDetail: jest.fn(async () => board),
      updateLine,
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getAllByLabelText('+')[0]!);
    await waitFor(() => expect(updateLine).toHaveBeenCalledWith('access', 'P1', 3));
  });

  it('ignores overlapping qty changes and disables instant when unavailable', async () => {
    const board = detail({
      deliveryType: 'STANDARD',
      paymentMethod: 'COD',
      deliveryTypes: [
        { type: 'STANDARD', enabled: true, fee: '0.00', reason: null },
        { type: 'INSTANT', enabled: false, fee: '25.00', reason: 'OUT_OF_RANGE' },
      ],
    });
    let release: (value: CartDetail) => void = () => undefined;
    const updateLine = jest.fn(
      () =>
        new Promise<CartDetail>((resolve) => {
          release = resolve;
        }),
    );
    const view = renderCart({
      readCartDetail: jest.fn(async () => board),
      updateLine,
    });
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByLabelText(cartInstant).props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(view.getAllByLabelText('+')[0]!);
    fireEvent.press(view.getAllByLabelText('+')[0]!);
    release(board);
    await waitFor(() => expect(updateLine).toHaveBeenCalledTimes(1));
  });

  it('places an order when checkout is allowed', async () => {
    const checkout = jest.fn(async () => ({
      id: 'ord-9',
      status: 'CONFIRMATION_PENDING',
      payable: '175.00',
      payment: null,
    })) as unknown as HomeApi['checkout'];
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          checkoutAllowed: true,
          checkoutBlockers: [],
          paymentMethod: 'COD',
          deliveryType: 'STANDARD',
          prescription: { required: false, statuses: [] },
          unfulfillableItems: [],
        }),
      ),
      checkout,
    });
    fireEvent.press(await view.findByLabelText(cartPlaceOrder));
    await waitFor(() => expect(checkout).toHaveBeenCalled());
    expect(await view.findByText('order-screen')).toBeTruthy();
  });

  it('opens Cashfree payment when checkout returns a session', async () => {
    const checkout = jest.fn(async () => ({
      id: 'ord-upi',
      status: 'PAYMENT_PENDING',
      payable: '175.00',
      payment: {
        provider: 'cashfree',
        status: 'PENDING',
        environment: 'sandbox',
        orderId: 'ord-upi',
        sessionId: 'session-upi',
      },
    })) as unknown as HomeApi['checkout'];
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          checkoutAllowed: true,
          checkoutBlockers: [],
          paymentMethod: 'UPI',
          deliveryType: 'STANDARD',
          prescription: { required: false, statuses: [] },
          unfulfillableItems: [],
          paymentMethods: [
            { type: 'COD', enabled: true, reason: null },
            { type: 'UPI', enabled: true, reason: null },
            { type: 'CARD', enabled: true, reason: null },
          ],
        }),
      ),
      checkout,
    });
    fireEvent.press(await view.findByLabelText(cartPlaceOrder));
    await waitFor(() => expect(checkout).toHaveBeenCalled());
    expect(await view.findByText('payment-screen')).toBeTruthy();
  });

  it('keeps the customer on cart when online checkout has no session', async () => {
    const checkout = jest.fn(async () => ({
      id: 'ord-bad',
      status: 'PAYMENT_PENDING',
      payable: '175.00',
      payment: null,
    })) as unknown as HomeApi['checkout'];
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          checkoutAllowed: true,
          checkoutBlockers: [],
          paymentMethod: 'CARD',
          deliveryType: 'STANDARD',
          prescription: { required: false, statuses: [] },
          unfulfillableItems: [],
        }),
      ),
      checkout,
    });
    fireEvent.press(await view.findByLabelText(cartPlaceOrder));
    await waitFor(() => expect(view.getByText(paymentMissingSession)).toBeTruthy());
    expect(view.queryByText('payment-screen')).toBeNull();
    expect(view.queryByText('order-screen')).toBeNull();
  });

  it('places an order while prescription is under review', async () => {
    const checkout = jest.fn(async () => ({
      id: 'ord-rx',
      status: 'CONFIRMATION_PENDING',
      payable: '175.00',
    })) as unknown as HomeApi['checkout'];
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          checkoutAllowed: false,
          checkoutBlockers: ['PRESCRIPTION_REQUIRED'],
          paymentMethod: 'COD',
          deliveryType: 'STANDARD',
          prescriptionUploadId: 'rx-wait',
          prescription: { required: true, statuses: ['PENDING_VERIFICATION'] },
          unfulfillableItems: [],
        }),
      ),
      checkout,
    });
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByText(cartRxPendingPlaceHint)).toBeTruthy();
    expect(view.getByLabelText(cartPlaceOrder).props.accessibilityState?.disabled).toBe(false);
    fireEvent.press(view.getByLabelText(cartPlaceOrder));
    await waitFor(() => expect(checkout).toHaveBeenCalled());
    expect(await view.findByText('order-screen')).toBeTruthy();
  });

  it('keeps the items and offers another address when no pharmacy delivers', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({
          stacks: [],
          unfulfillableItems: ['P1', 'P2'],
          checkoutAllowed: false,
          checkoutBlockers: ['NOT_SERVICEABLE', 'NO_STACK'],
        }),
      ),
    });
    expect((await view.findAllByText(notDeliveringTitle)).length).toBeGreaterThan(0);
    expect(view.getByText('Telma-H')).toBeTruthy();
    expect(view.queryByText(cartUnfulfillable(['P1', 'P2']))).toBeNull();
    expect(view.getByLabelText(cartPlaceOrder).props.accessibilityState).toEqual({
      disabled: true,
    });
    fireEvent.press(view.getByLabelText(notDeliveringAction));
  });

  it('blocks a closed pharmacy, then allows it once the app returns after opening', async () => {
    const readCartDetail = jest
      .fn()
      .mockResolvedValueOnce(
        detail({
          checkoutAllowed: false,
          checkoutBlockers: ['PHARMACY_CLOSED'],
          opensAt: '2099-01-05T09:00:00+05:30',
        }),
      )
      .mockResolvedValue(
        detail({ checkoutAllowed: true, checkoutBlockers: [], notice: 'We picked another' }),
      );
    const view = renderCart({ readCartDetail });
    const message = `${cartPharmacyClosed}. Opens Monday at 9 am`;
    expect((await view.findAllByText(message)).length).toBeGreaterThan(0);
    expect(view.queryByLabelText(notDeliveringAction)).toBeNull();
    expect(view.getByLabelText(cartPlaceOrder).props.accessibilityState).toEqual({
      disabled: true,
    });
    act(() => changeAppState('background'));
    expect(readCartDetail).toHaveBeenCalledTimes(1);
    act(() => changeAppState('active'));
    expect(await view.findByText('We picked another')).toBeTruthy();
    expect(view.queryByText(message)).toBeNull();
    expect(view.getByLabelText(cartPlaceOrder).props.accessibilityState).toEqual({
      disabled: false,
    });
  });

  it('reads the cart again when checkout is refused', async () => {
    const readCartDetail = jest
      .fn()
      .mockResolvedValueOnce(detail({ checkoutAllowed: true, checkoutBlockers: [] }))
      .mockResolvedValueOnce(
        detail({ checkoutAllowed: false, checkoutBlockers: ['PHARMACY_CLOSED'] }),
      );
    const checkout = jest.fn(async () => {
      throw new Error('refused');
    });
    const view = renderCart({ readCartDetail, checkout });
    fireEvent.press(await view.findByLabelText(cartPlaceOrder));
    expect((await view.findAllByText(cartPharmacyClosed)).length).toBeGreaterThan(0);
    expect(checkout).toHaveBeenCalledWith('access', detail().totals.payable);
  });

  it('keeps the cart when checkout is refused and the cart cannot be read again', async () => {
    const readCartDetail = jest
      .fn()
      .mockResolvedValueOnce(detail({ checkoutAllowed: true, checkoutBlockers: [] }))
      .mockRejectedValue(new Error('offline'));
    const checkout = jest.fn(async () => {
      throw new Error('refused');
    });
    const view = renderCart({ readCartDetail, checkout });
    fireEvent.press(await view.findByLabelText(cartPlaceOrder));
    await waitFor(() => expect(readCartDetail).toHaveBeenCalledTimes(2));
    expect(await view.findByText('refused')).toBeTruthy();
    expect(view.getByText('Telma-H')).toBeTruthy();
  });

  it('shows place-order failure and no-address copy', async () => {
    const view = renderCart(
      {
        readCartDetail: jest.fn(async () =>
          detail({
            checkoutAllowed: true,
            checkoutBlockers: [],
            paymentMethod: 'COD',
            deliveryType: 'STANDARD',
            prescription: { required: false, statuses: [] },
            stacks: [],
            unfulfillableItems: [],
          }),
        ),
        checkout: jest.fn(async () => {
          throw new Error('blocked');
        }),
      },
      false,
    );
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByText(cartNoAddress)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartPlaceOrder));
    await waitFor(() => expect(view.getByText('blocked')).toBeTruthy());
  });

  it('changes address and opens rider note', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () =>
        detail({ prescription: { required: false, statuses: [] } }),
      ),
    });
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByText('Gate 2')).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartChangeAddress));
    fireEvent.press(view.getByText('Gate 2'));
    expect(view.getByText(checkoutTitle)).toBeTruthy();
  });

  it('surfaces mutation failures without crashing', async () => {
    const view = renderCart({
      readCartDetail: jest.fn(async () => detail({ couponCode: 'X', couponProblem: null })),
      clearCoupon: jest.fn(async () => {
        throw new Error(cartFailed);
      }),
    });
    await view.findByText('Moov Cool Therapy Gel');
    fireEvent.press(view.getByLabelText(cartClearCoupon));
    await waitFor(() => expect(view.getByText(cartFailed)).toBeTruthy());
  });

  it('removes a line when qty hits zero', async () => {
    const board = detail({
      lines: [
        {
          productId: 'P1',
          name: 'Moov Cool Therapy Gel',
          image: null,
          qty: 1,
          assignedPharmacyId: 'ph-1',
          onlineMrp: null,
          onlinePrice: null,
          lineTotal: null,
          available: true,
          requiresPrescription: false,
        },
      ],
      stacks: [
        {
          rank: 2,
          pharmacyCount: 1,
          estimatedTotal: '80.00',
          selected: true,
          pharmacies: [
            {
              pharmacyId: 'ph-1',
              name: 'Only',
              distanceKm: 0.5,
              deliveryAmount: '0.00',
              payable: '80.00',
              problem: null,
            },
          ],
        },
      ],
      prescription: { required: false, statuses: [] },
      unfulfillableItems: [],
      couponCode: 'SAVE',
      couponProblem: null,
      totals: { ...emptyCartDetail.totals, merchandise: '80.00', payable: '80.00' },
    });
    const removeLine = jest.fn(async () => emptyCartDetail);
    const view = renderCart({
      readCartDetail: jest.fn(async () => board),
      removeLine,
    });
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByText('—')).toBeTruthy();
    fireEvent.press(view.getByLabelText('-'));
    await waitFor(() => expect(removeLine).toHaveBeenCalledWith('access', 'P1'));
  });

  it('shows empty rider note prompt when address has none', async () => {
    const state = signedInState();
    state.address = {
      ...initialAddressState,
      status: 'ready',
      items: [addressFixture({ selected: true, riderNote: null })],
    };
    const view = renderWithStore(
      <NavigationContainer>
        <Root.Navigator>
          <Root.Screen name="Cart" component={CartScreen} />
        </Root.Navigator>
      </NavigationContainer>,
      {
        homeApi: {
          readCartDetail: jest.fn(async () =>
            detail({
              prescription: { required: false, statuses: [] },
              checkoutAllowed: true,
              checkoutBlockers: [],
              paymentMethod: 'CARD',
              deliveryType: 'INSTANT',
            }),
          ),
        } as unknown as HomeApi,
        preloadedState: state,
      },
    );
    await view.findByText('Moov Cool Therapy Gel');
    expect(view.getByText('Add instructions for the rider')).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartPlaceOrder));
  });
});
