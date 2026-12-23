jest.mock('../../api/tracking', () => ({
  ...jest.requireActual('../../api/tracking'),
  createTrackingApi: () => ({
    snapshot: async () => ({
      status: 'CONFIRMATION_PENDING',
      latitude: null,
      longitude: null,
      distanceMeters: null,
      durationSeconds: null,
    }),
    follow: () => () => undefined,
  }),
}));

import { act, fireEvent } from '@testing-library/react-native';
import { Image, Linking, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { TrackingApi, TrackingSnapshot } from '../../api/tracking';
import type { CustomerOrder } from '../../types/order-detail';
import {
  orderDeliveryPinTitle,
  orderPlacedBack,
  orderPlacedBadge,
  orderTrackingBack,
  orderTrackingCallRider,
  orderTrackingCancel,
  orderTrackingCancelConfirm,
  orderTrackingCancelPaid,
  orderTrackingCancelTitle,
  orderTrackingCancelUnpaid,
  orderTrackingKeep,
  orderTrackingRefund,
  orderTrackingCopied,
  orderTrackingCopy,
  orderTrackingExpired,
  orderTrackingGetHelp,
  orderTrackingHelp,
  orderTrackingHome,
  orderTrackingNeedHelp,
  orderTrackingReorder,
  orderTrackingRetry,
  orderTrackingStagePacking,
  orderTrackingStore,
  orderTrackingWaitingTitle,
  orderTrackingWrong,
} from '../../utils/copy';
import { OrderPlacedScreen } from '../OrderPlacedScreen';
import { OrderTrackingScreen } from './OrderTrackingScreen';
import { mapHeight } from './OrderTrackingScreen.styles';

const Stack = createNativeStackNavigator();

const order: CustomerOrder = {
  id: 'ord-42',
  status: 'CONFIRMATION_PENDING',
  statusNote: null,
  paymentMethod: 'COD',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: null,
  lines: [
    {
      pharmacyId: 'ph-1',
      productId: 'P1',
      name: 'Moov',
      image: 'https://img/m.png',
      qty: 1,
      unitPrice: '76.00',
      lineTotal: '76.00',
      requiresPrescription: false,
    },
    {
      pharmacyId: 'ph-1',
      productId: 'P2',
      name: 'Telma',
      image: null,
      qty: 1,
      unitPrice: '161.00',
      lineTotal: '161.00',
      requiresPrescription: true,
    },
  ],
  pharmacies: [
    {
      pharmacyId: 'ph-1',
      name: 'HealthFirst Chemist',
      distanceKm: 1.2,
      drugLicenceNo: 'KA-1',
      pharmacistName: 'Meena Rao',
      merchandise: '237.00',
      delivery: '0.00',
      discount: '0.00',
      payable: '237.00',
      phone: '918012345678',
      address: '7th Cross',
      city: 'Bengaluru',
      latitude: 12.93,
      longitude: 77.58,
    },
  ],
  address: {
    label: 'home',
    line1: 'Flat 302',
    line2: 'Jayanagar',
    landmark: null,
    city: 'Bengaluru',
    pincode: '560041',
    receiverName: 'Priya',
    receiverPhone: '9845012345',
    latitude: 12.97,
    longitude: 77.6,
  },
  deliveryInstructions: null,
  eta: { distanceKm: 1.2, minutesLow: 32, minutesHigh: 47 },
  reward: { earned: 0, walletBalance: 0 },
  currency: 'INR',
  merchandise: '237.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '0.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '274.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [{ status: 'CONFIRMATION_PENDING', occurredAt: '2026-10-30T10:42:00Z' }],
  payment: null,
};

const clock = Date.parse('2026-10-30T10:50:00Z');

function renderScreen(
  current: CustomerOrder = order,
  tracking?: TrackingApi,
  copyText?: (value: string) => Promise<boolean>,
  at = clock,
  homeApi = idleHomeApi({ getOrder: jest.fn(async () => current) }),
) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName="OrderTracking">
        <Stack.Screen name="Tabs">{() => <Text>home-screen</Text>}</Stack.Screen>
        <Stack.Screen name="Help">{() => <Text>help-screen</Text>}</Stack.Screen>
        <Stack.Screen name="OrderTracking" initialParams={{ orderId: current.id }}>
          {() => <OrderTrackingScreen tracking={tracking} copyText={copyText} now={() => at} />}
        </Stack.Screen>
        <Stack.Screen name="OrderPlaced" component={OrderPlacedScreen} />
        <Stack.Screen name="Product">
          {({ navigation }) => <Text onPress={() => navigation.goBack()}>product-screen</Text>}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    {
      preloadedState: signedInState(),
      homeApi,
    },
  );
}

describe('OrderTrackingScreen', () => {
  it('shows a confirmation-pending order and the shared actions', async () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const view = renderScreen(order, undefined, async () => true);
    expect(await view.findByText(orderTrackingWaitingTitle)).toBeTruthy();
    expect(view.getByText('Placed')).toBeTruthy();
    expect(view.getByText(orderTrackingStagePacking)).toBeTruthy();
    expect(view.getByLabelText(orderTrackingCancel)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingCopy));
    expect(await view.findByText(orderTrackingCopied)).toBeTruthy();
    expect(view.UNSAFE_getAllByType(Image)).toHaveLength(1);
    fireEvent.press(view.getByLabelText('Open Moov photo'));
    expect(await view.findByText('product-screen')).toBeTruthy();
    fireEvent.press(view.getByText('product-screen'));
    fireEvent.press(view.getByLabelText(/items/));
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    expect(view.getByText('Moov')).toBeTruthy();
    expect(view.getByText('Telma')).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderPlacedBack));
    expect(await view.findByText(orderTrackingWaitingTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingStore));
    fireEvent.press(view.getByLabelText(orderTrackingWrong));
    expect(await view.findByText('help-screen')).toBeTruthy();
    Platform.OS = os;
    open.mockRestore();
  });

  it('cancels after a confirmation and says a paid order is refunded', async () => {
    const payment = {
      provider: 'cashfree',
      status: 'PAID',
      orderId: 'cf',
      sessionId: null,
      environment: null,
    };
    const paid = orderAt('CONFIRMATION_PENDING', { payment, platformFee: '5.00' });
    const cancelled = orderAt('CANCELLED', { payment: { ...payment, status: 'REFUNDED' } });
    const homeApi = idleHomeApi({
      getOrder: jest.fn(async () => paid),
      cancelOrder: jest.fn(async () => cancelled),
    });
    const view = renderScreen(paid, undefined, undefined, clock, homeApi);
    fireEvent.press(await view.findByLabelText(orderTrackingCancel));
    expect(view.getByText(orderTrackingCancelPaid('₹5'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingKeep));
    expect(view.queryByText(orderTrackingCancelTitle)).toBeNull();
    expect(homeApi.cancelOrder).not.toHaveBeenCalled();
    fireEvent.press(view.getByLabelText(orderTrackingCancel));
    fireEvent.press(view.getByLabelText(orderTrackingCancelConfirm));
    expect(await view.findByText(orderTrackingRefund, { exact: false })).toBeTruthy();
    expect(homeApi.cancelOrder).toHaveBeenCalledWith('access', order.id);
    expect(view.queryByLabelText(orderTrackingCancel)).toBeNull();
    expect(view.getByLabelText(orderTrackingReorder)).toBeTruthy();
  });

  it('leaves the fee out when a paid order had none', async () => {
    const payment = {
      provider: 'cashfree',
      status: 'PAID',
      orderId: 'cf',
      sessionId: null,
      environment: null,
    };
    const view = renderScreen(orderAt('CONFIRMATION_PENDING', { payment }));
    fireEvent.press(await view.findByLabelText(orderTrackingCancel));
    expect(view.getByText(orderTrackingCancelPaid(null))).toBeTruthy();
  });

  it('shows why a cancel was refused and the order as it is now', async () => {
    const homeApi = idleHomeApi({
      getOrder: jest
        .fn()
        .mockResolvedValueOnce(order)
        .mockResolvedValue(orderAt('ASSIGNING_RIDER')),
      cancelOrder: jest.fn(async () => {
        throw new Error('Order cannot be cancelled now');
      }),
    });
    const view = renderScreen(order, undefined, undefined, clock, homeApi);
    fireEvent.press(await view.findByLabelText(orderTrackingCancel));
    expect(view.getByText(orderTrackingCancelUnpaid)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingCancelConfirm));
    expect(await view.findByText('Order cannot be cancelled now')).toBeTruthy();
    expect(await view.findByText('Finding a rider')).toBeTruthy();
    expect(view.queryByLabelText(orderTrackingCancel)).toBeNull();
  });

  it('fills the status bar once the map is scrolled past', async () => {
    const view = renderScreen();
    const page = await view.findByTestId('tracking-scroll');
    const scrollTo = (y: number) =>
      fireEvent.scroll(page, { nativeEvent: { contentOffset: { x: 0, y } } });
    expect(view.queryByTestId('tracking-status-fill')).toBeNull();
    scrollTo(mapHeight);
    expect(view.getByTestId('tracking-status-fill')).toBeTruthy();
    scrollTo(0);
    expect(view.queryByTestId('tracking-status-fill')).toBeNull();
  });

  it('goes home and back, and retries a failed load', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no maps'));
    const home = renderScreen();
    fireEvent.press(await home.findByLabelText(orderTrackingStore));
    fireEvent.press(home.getByLabelText(orderTrackingHome));
    expect(await home.findByText('home-screen')).toBeTruthy();

    const back = renderScreen();
    fireEvent.press(await back.findByLabelText(orderTrackingBack));
    expect(back.getByLabelText(orderTrackingBack)).toBeTruthy();

    const failing = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderTracking">
          <Stack.Screen name="OrderTracking" initialParams={{ orderId: 'ord-42' }}>
            {() => <OrderTrackingScreen />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>,
      {
        preloadedState: signedInState(),
        homeApi: idleHomeApi({
          getOrder: jest.fn(async () => {
            throw new Error('offline');
          }),
        }),
      },
    );
    fireEvent.press(await failing.findByLabelText(orderTrackingRetry));
    expect(await failing.findByText('offline')).toBeTruthy();
    open.mockRestore();
  });

  it('follows the rider through packing, the trip, a late arrival, delivery, and cancellation', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const packing = renderScreen(
      orderAt('RIDER_ASSIGNED', { rider: { phone: '919800000099', displayName: 'Rae' } }),
      client('RIDER_ASSIGNED', { latitude: 12.94, longitude: 77.59, durationSeconds: 600 }),
    );
    expect(await packing.findByText('Rider is heading to the store')).toBeTruthy();
    expect(packing.getByText('Your delivery partner')).toBeTruthy();
    fireEvent.press(packing.getByLabelText(orderTrackingCallRider));

    const moving = renderScreen(
      orderAt('RIDER_ON_THE_WAY', { deliveryOtp: '4821' }),
      client('RIDER_ON_THE_WAY', { latitude: 12.95, longitude: 77.59, durationSeconds: 540 }),
    );
    expect(await moving.findByText('Arriving in 9 min')).toBeTruthy();
    expect(moving.getByLabelText(`${orderDeliveryPinTitle} 4 8 2 1`)).toBeTruthy();
    expect(moving.getByLabelText(orderTrackingNeedHelp)).toBeTruthy();
    fireEvent.press(moving.getByLabelText(orderTrackingHelp));
    expect(await moving.findByText('help-screen')).toBeTruthy();

    const late = renderScreen(
      orderAt('RIDER_ON_THE_WAY', {
        createdAt: '2020-01-01T00:00:00Z',
        rider: { phone: '919800000099', displayName: 'Rae' },
      }),
      client('RIDER_ON_THE_WAY', { latitude: 12.95, longitude: 77.59, durationSeconds: null }),
    );
    expect(await late.findAllByText('Taking longer than usual')).toHaveLength(2);
    fireEvent.press(late.getByLabelText('Call HealthFirst Chemist'));
    fireEvent.press(late.getAllByLabelText(orderTrackingCallRider)[0]!);
    fireEvent.press(late.getByLabelText(orderTrackingGetHelp));
    expect(await late.findByText('help-screen')).toBeTruthy();

    const door = renderScreen(orderAt('RIDER_ARRIVED_CUSTOMER', { deliveryOtp: '4821' }));
    expect(await door.findByText('Rider has arrived')).toBeTruthy();
    expect(door.getByLabelText(`${orderDeliveryPinTitle} 4 8 2 1`)).toBeTruthy();

    const delivered = renderScreen(orderAt('DELIVERED', { deliveryOtp: '4821' }));
    expect(await delivered.findByText('Order delivered')).toBeTruthy();
    expect(delivered.queryByText(orderDeliveryPinTitle)).toBeNull();

    const cancelled = renderScreen(orderAt('CANCELLED'));
    expect(await cancelled.findByText('Order cancelled')).toBeTruthy();
    fireEvent.press(cancelled.getByLabelText(orderTrackingReorder));
    expect(await cancelled.findByText('home-screen')).toBeTruthy();

    const sparse = renderScreen(
      orderAt('ASSIGNING_RIDER', {
        pharmacies: [
          {
            ...order.pharmacies[0]!,
            drugLicenceNo: null,
            pharmacistName: null,
            phone: null,
            latitude: null,
            longitude: null,
            address: null,
            city: null,
            name: null,
          },
        ],
        address: null,
        eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
        lines: [{ ...order.lines[1]!, image: null }],
      }),
    );
    expect(await sparse.findByText('Finding a rider')).toBeTruthy();
    expect(sparse.queryByLabelText(orderTrackingCancel)).toBeNull();
    expect(sparse.getByText('Store')).toBeTruthy();
    fireEvent.press(sparse.getByLabelText(orderTrackingNeedHelp));
    expect(await sparse.findByText('help-screen')).toBeTruthy();

    const lateQuiet = renderScreen(
      orderAt('RIDER_ON_THE_WAY', {
        createdAt: '2020-01-01T00:00:00Z',
        pharmacies: [{ ...order.pharmacies[0]!, phone: null }],
        rider: null,
      }),
    );
    expect(await lateQuiet.findAllByText('Taking longer than usual')).toHaveLength(2);
    expect(lateQuiet.queryByLabelText('Call HealthFirst Chemist')).toBeNull();
    expect(lateQuiet.queryByLabelText(orderTrackingCallRider)).toBeNull();

    const licenceOnly = renderScreen(
      orderAt('PRESCRIPTION_PENDING', {
        pharmacies: [{ ...order.pharmacies[0]!, pharmacistName: null }],
        address: { ...order.address!, receiverName: '', receiverPhone: '' },
      }),
    );
    expect(await licenceOnly.findByText('Waiting on a prescription')).toBeTruthy();
    expect(licenceOnly.getByText('Drug licence KA-1')).toBeTruthy();

    const pharmacistOnly = renderScreen(
      orderAt('CONFIRMATION_PENDING', {
        pharmacies: [
          { ...order.pharmacies[0]!, drugLicenceNo: null, latitude: 12.93, longitude: null },
        ],
      }),
    );
    expect(await pharmacistOnly.findByText('Registered pharmacist Meena Rao')).toBeTruthy();
    open.mockRestore();
  });

  it('keeps the sheet when tracking drops and reloads after a status change', async () => {
    const calls = { n: 0 };
    let report: ((snapshot: TrackingSnapshot) => void) | null = null;
    const tracking: TrackingApi = {
      snapshot: async () => {
        throw new Error('missing');
      },
      follow(_token, _orderId, onSnapshot) {
        report = onSnapshot;
        return () => undefined;
      },
    };
    const next = orderAt('RIDER_ASSIGNED');
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderTracking">
          <Stack.Screen name="OrderTracking" initialParams={{ orderId: 'ord-42' }}>
            {() => <OrderTrackingScreen tracking={tracking} copyText={async () => false} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>,
      {
        preloadedState: signedInState(),
        homeApi: idleHomeApi({
          getOrder: jest.fn(async () => {
            calls.n += 1;
            if (calls.n === 1) return order;
            if (calls.n === 2) throw new Error('later');
            return next;
          }),
        }),
      },
    );
    expect(await view.findByText(orderTrackingWaitingTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingCopy));
    expect(view.getByText(orderTrackingCopy)).toBeTruthy();
    await act(async () => {
      report?.({
        status: 'RIDER_ASSIGNED',
        latitude: null,
        longitude: null,
        distanceMeters: null,
        durationSeconds: null,
      });
    });
    expect(await view.findByText('Rider is heading to the store')).toBeTruthy();

    const signedOut = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderTracking">
          <Stack.Screen name="OrderTracking" initialParams={{ orderId: 'ord-42' }}>
            {() => <OrderTrackingScreen />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>,
      { homeApi: idleHomeApi({ getOrder: jest.fn(async () => order) }) },
    );
    expect(await signedOut.findByText('Sign in is required')).toBeTruthy();

    const partialPin = renderScreen(
      order,
      client('CONFIRMATION_PENDING', {
        latitude: 12.2,
        longitude: null as unknown as number,
        durationSeconds: null,
      }),
    );
    expect(await partialPin.findByText(orderTrackingWaitingTitle)).toBeTruthy();

    const deliveredLive = renderScreen(order, client('DELIVERED'));
    expect(await deliveredLive.findByText('Order delivered')).toBeTruthy();
    const cancelledLive = renderScreen(order, client('CANCELLED'));
    expect(await cancelledLive.findByText('Order cancelled')).toBeTruthy();

    const expired = renderScreen(order, client('EXPIRED'));
    expect(await expired.findByText(orderTrackingExpired)).toBeTruthy();

    let finish: ((snapshot: TrackingSnapshot) => void) | null = null;
    const late = renderScreen(order, {
      snapshot: async () => {
        throw new Error('unused');
      },
      follow(_token, _orderId, onSnapshot) {
        finish = onSnapshot;
        return () => undefined;
      },
    });
    late.unmount();
    await act(async () => {
      finish?.({
        status: 'CONFIRMATION_PENDING',
        latitude: 1,
        longitude: 2,
        distanceMeters: null,
        durationSeconds: null,
      });
    });
  });
});

function orderAt(status: string, patch: Partial<CustomerOrder> = {}): CustomerOrder {
  return { ...order, status, events: [{ status, occurredAt: order.createdAt }], ...patch };
}

function client(
  status: string,
  pin?: { latitude: number; longitude: number; durationSeconds: number | null },
): TrackingApi {
  const snapshot = {
    status,
    latitude: pin?.latitude ?? null,
    longitude: pin?.longitude ?? null,
    distanceMeters: null,
    durationSeconds: pin?.durationSeconds ?? null,
  };
  return {
    async snapshot() {
      return snapshot;
    },
    follow(_token, _orderId, onSnapshot) {
      onSnapshot(snapshot);
      return () => undefined;
    },
  };
}
