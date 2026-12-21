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

import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { CustomerOrder } from '../../types/order-detail';
import {
  orderDeliveryPinTitle,
  orderPlacedBadge,
  orderPlacedBadgeCancelled,
  orderPlacedBadgeDelivered,
  orderPlacedBadgePacking,
  orderPlacedBadgeWay,
  orderPlacedCancelledTitle,
  orderPlacedHappenedAccent,
  orderPlacedHelpCentre,
  orderPlacedHelpTitle,
  orderPlacedNextAccent,
  orderPlacedNextLead,
  orderPlacedNextPacked,
  orderPlacedNextRx,
  orderPlacedNextWay,
  orderPlacedNotifyAction,
  orderPlacedPharmacyOrder,
  orderPlacedRefundPolicy,
  orderPlacedRetry,
  orderPlacedSplit,
  orderPlacedTrack,
  orderTrackingBack,
  orderTrackingDeliveredTitle,
  orderTrackingWaitingTitle,
} from '../../utils/copy';
import { OrderTrackingScreen } from '../OrderTrackingScreen';
import { OrderPlacedScreen } from './OrderPlacedScreen';

const Stack = createNativeStackNavigator();

function Stub({ label }: { label: string }) {
  return <Text>{label}</Text>;
}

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
      image: null,
      qty: 1,
      unitPrice: '76.00',
      lineTotal: '76.00',
      requiresPrescription: false,
    },
    {
      pharmacyId: 'ph-1',
      productId: 'P2',
      name: 'Telma',
      image: 'https://img/t.png',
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
      drugLicenceNo: 'KA-DL-22118',
      pharmacistName: 'Meena Rao',
      merchandise: '237.00',
      delivery: '0.00',
      discount: '0.00',
      payable: '242.00',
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
  },
  deliveryInstructions: 'Leave at the door',
  eta: { distanceKm: 1.2, minutesLow: 20, minutesHigh: 35 },
  reward: { earned: 15, walletBalance: 15 },
  currency: 'INR',
  merchandise: '237.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '10.00',
  handlingFee: '5.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '252.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [{ status: 'CONFIRMATION_PENDING', occurredAt: '2026-10-30T10:42:00Z' }],
  payment: null,
};

function renderOrder(homeApi = idleHomeApi({ getOrder: jest.fn(async () => order) })) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName="OrderPlaced">
        <Stack.Screen
          name="OrderPlaced"
          component={OrderPlacedScreen}
          initialParams={{ orderId: 'ord-42' }}
        />
        <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
        <Stack.Screen name="Help">{() => <Stub label="help-screen" />}</Stack.Screen>
        <Stack.Screen name="Product">
          {({ navigation }) => <Text onPress={() => navigation.goBack()}>product-screen</Text>}
        </Stack.Screen>
        <Stack.Screen name="Legal">{() => <Stub label="legal-screen" />}</Stack.Screen>
        <Stack.Screen name="Privacy">{() => <Stub label="privacy-screen" />}</Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { homeApi, preloadedState: signedInState() },
  );
}

describe('OrderPlacedScreen', () => {
  it('loads the order and opens tracking and help', async () => {
    const view = renderOrder();
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    expect(view.getAllByText('HealthFirst Chemist').length).toBeGreaterThan(0);
    expect(view.getByText('Telma')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open Telma'));
    expect(await view.findByText('product-screen')).toBeTruthy();
    view.unmount();

    const again = renderOrder();
    expect(await again.findByText(orderPlacedBadge)).toBeTruthy();
    fireEvent.press(again.getAllByLabelText('Open Telma photo')[1]!);
    expect(await again.findByText('product-screen')).toBeTruthy();
    again.unmount();

    const loaded = renderOrder();
    expect(await loaded.findByText(orderPlacedBadge)).toBeTruthy();
    fireEvent.press(loaded.getAllByLabelText('Open Telma photo')[0]!);
    expect(await loaded.findByText('product-screen')).toBeTruthy();
    fireEvent.press(loaded.getByText('product-screen'));
    expect(await loaded.findByText(orderPlacedBadge)).toBeTruthy();
    expect(loaded.getByText('You earned ₹15 MedMate Money')).toBeTruthy();
    expect(loaded.getByText(new RegExp(`${orderPlacedNextLead}`))).toBeTruthy();
    expect(loaded.getByText(orderPlacedNextAccent)).toBeTruthy();
    expect(loaded.getByText(orderPlacedNextRx)).toBeTruthy();
    expect(loaded.getByText(orderPlacedNextPacked)).toBeTruthy();
    expect(loaded.getByText(orderPlacedNextWay)).toBeTruthy();
    expect(loaded.queryByText(/One more step: verify your prescription/i)).toBeNull();
    expect(loaded.queryByText(/Or upload a prescription instead/i)).toBeNull();

    fireEvent.press(loaded.getByLabelText(`${orderPlacedTrack} banner`));
    expect(await loaded.findByText(orderTrackingWaitingTitle)).toBeTruthy();
    fireEvent.press(loaded.getByLabelText(orderTrackingBack));
    expect(await loaded.findByText(orderPlacedBadge)).toBeTruthy();

    fireEvent.press(loaded.getByLabelText(orderPlacedHelpCentre));
    expect(await loaded.findByText('help-screen')).toBeTruthy();
  });

  it('retries after a failed load and opens refund', async () => {
    const getOrder = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(order);
    const view = renderOrder(idleHomeApi({ getOrder }));
    fireEvent.press(await view.findByLabelText(orderPlacedRetry));
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderPlacedRefundPolicy));
    expect(await view.findByText('legal-screen')).toBeTruthy();
  });

  it('opens privacy from notifications', async () => {
    const view = renderOrder();
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderPlacedNotifyAction));
    expect(await view.findByText('privacy-screen')).toBeTruthy();
  });

  it('lists every pharmacy order from the same payment', async () => {
    const ids = ['ord-42', 'ord-far'];
    const near: CustomerOrder = {
      ...order,
      checkoutOrderIds: ids,
      payable: '100.00',
    };
    const far: CustomerOrder = {
      ...order,
      id: 'ord-far',
      checkoutOrderIds: ids,
      payable: '80.00',
      lines: [{ ...order.lines[0]!, pharmacyId: 'ph-2', productId: 'P9', name: 'Crocin' }],
      pharmacies: [],
    };
    const view = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async (_token: string, orderId: string) =>
          orderId === 'ord-far' ? far : near,
        ),
      }),
    );
    expect(await view.findByText(orderPlacedSplit(2))).toBeTruthy();
    expect(view.getByText('₹180')).toBeTruthy();
    expect(view.getByText('₹80')).toBeTruthy();
    expect(view.getByLabelText(orderPlacedPharmacyOrder('Pharmacy'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderPlacedPharmacyOrder('HealthFirst Chemist')));
    expect(view.getByText(orderPlacedSplit(2))).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderPlacedPharmacyOrder('Pharmacy')));
    expect(await view.findAllByText('Pharmacy')).toBeTruthy();
  });

  it('keeps the placed order when a sibling order cannot be loaded', async () => {
    const ids = ['ord-42', 'ord-far'];
    const near: CustomerOrder = { ...order, checkoutOrderIds: ids };
    const view = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async (_token: string, orderId: string) => {
          if (orderId === 'ord-far') throw new Error('offline');
          return near;
        }),
      }),
    );
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    expect(view.queryByText(orderPlacedSplit(2))).toBeNull();
  });

  it('sends payment-pending orders to Payment', async () => {
    const pendingPay: CustomerOrder = {
      ...order,
      status: 'PAYMENT_PENDING',
      paymentMethod: 'UPI',
      payment: {
        provider: 'cashfree',
        status: 'PENDING',
        environment: 'sandbox',
        orderId: 'ord-42',
        sessionId: 'session-42',
      },
    };
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderPlaced">
          <Stack.Screen
            name="OrderPlaced"
            component={OrderPlacedScreen}
            initialParams={{ orderId: 'ord-42' }}
          />
          <Stack.Screen name="Payment">{() => <Stub label="payment-screen" />}</Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({ getOrder: jest.fn(async () => pendingPay) }),
        preloadedState: signedInState(),
      },
    );
    expect(await view.findByText('payment-screen')).toBeTruthy();
  });

  it('hides the prescription timeline step for OTC-only orders', async () => {
    const otc: CustomerOrder = {
      ...order,
      lines: order.lines.map((line) => ({ ...line, requiresPrescription: false })),
    };
    const view = renderOrder(idleHomeApi({ getOrder: jest.fn(async () => otc) }));
    expect(await view.findByText(orderPlacedBadge)).toBeTruthy();
    expect(view.getByText(orderPlacedNextPacked)).toBeTruthy();
    expect(view.getByText(orderPlacedNextWay)).toBeTruthy();
    expect(view.queryByText(orderPlacedNextRx)).toBeNull();
  });

  it('covers sparse order details without eta, fees, or rewards', async () => {
    const sparse: CustomerOrder = {
      ...order,
      status: 'DELIVERED',
      statusNote: null,
      paymentMethod: 'UPI',
      address: null,
      deliveryInstructions: null,
      handlingFee: '0.00',
      platformFee: '0.00',
      reward: { earned: 0, walletBalance: 0 },
      eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
      pharmacies: [
        { ...order.pharmacies[0]!, name: null, drugLicenceNo: null, pharmacistName: null },
      ],
      lines: [{ ...order.lines[0]!, image: null, requiresPrescription: false }],
    };
    const view = renderOrder(idleHomeApi({ getOrder: jest.fn(async () => sparse) }));
    expect(await view.findByText(orderPlacedBadgeDelivered)).toBeTruthy();
    expect(view.getByText(orderPlacedHappenedAccent)).toBeTruthy();
    expect(view.queryByText(orderPlacedNextAccent)).toBeNull();
    expect(view.queryByLabelText(`${orderPlacedTrack} banner`)).toBeNull();
    expect(view.queryByText(/You earned/)).toBeNull();
    fireEvent.press(view.getByLabelText(orderPlacedTrack));
    expect(await view.findByText(orderTrackingDeliveredTitle)).toBeTruthy();
  });

  it('follows packing, the trip, a missing estimate, and cancellation', async () => {
    const packing = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async () => ({
          ...order,
          status: 'RIDER_ASSIGNED',
          deliveryOtp: '4821',
        })),
      }),
    );
    expect(await packing.findByText(orderPlacedBadgePacking)).toBeTruthy();
    expect(packing.queryByText(orderDeliveryPinTitle)).toBeNull();
    expect(packing.getByText(orderPlacedHelpTitle)).toBeTruthy();
    expect(packing.getByLabelText(`${orderPlacedTrack} banner`)).toBeTruthy();

    const moving = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async () => ({
          ...order,
          status: 'RIDER_ON_THE_WAY',
          deliveryOtp: '4821',
        })),
      }),
    );
    expect(await moving.findByText(orderPlacedBadgeWay)).toBeTruthy();
    expect(moving.getByLabelText(`${orderDeliveryPinTitle} 4 8 2 1`)).toBeTruthy();

    const quiet = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async () => ({
          ...order,
          eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
        })),
      }),
    );
    expect(await quiet.findByText(orderPlacedBadge)).toBeTruthy();
    expect(quiet.queryByLabelText(`${orderPlacedTrack} banner`)).toBeNull();

    const cancelled = renderOrder(
      idleHomeApi({
        getOrder: jest.fn(async () => ({
          ...order,
          status: 'CANCELLED',
          payment: {
            provider: 'cashfree',
            status: 'PAID',
            environment: 'sandbox' as const,
            orderId: 'ord-42',
            sessionId: null,
          },
        })),
      }),
    );
    expect(await cancelled.findByText(orderPlacedBadgeCancelled)).toBeTruthy();
    expect(cancelled.getByText(orderPlacedCancelledTitle)).toBeTruthy();
    expect(cancelled.queryByText(orderPlacedNextLead)).toBeNull();
    expect(cancelled.queryByLabelText(`${orderPlacedTrack} banner`)).toBeNull();
  });
});
