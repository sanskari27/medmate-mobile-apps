import { fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';
import { Pressable } from 'react-native';

import {
  idleHomeApi,
  orderListPayload,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import type { CustomerOrder, CustomerOrderList } from '../../types/order-detail';
import {
  orderPlacedShortId,
  orderPlacedStatusLabel,
  ordersAccountBack,
  ordersBill,
  ordersPaidOnce,
  ordersEmptyActive,
  ordersEmptyCancelled,
  ordersEmptyDelivered,
  ordersHelp,
  ordersLoading,
  ordersRetry,
  ordersTabLabel,
  ordersTitle,
  ordersTrack,
  ordersTrackOrder,
  ordersTrust,
  ordersViewOrder,
  ordersRxNeeded,
} from '../../utils/copy';
import { OrdersScreen } from './OrdersScreen';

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
      productId: 'moov',
      name: 'Moov Cool Therapy Gel',
      image: 'https://cdn.example/moov.png',
      qty: 1,
      unitPrice: '38.00',
      lineTotal: '38.00',
      requiresPrescription: true,
    },
  ],
  pharmacies: [
    {
      pharmacyId: 'ph-1',
      name: 'HealthFirst Chemist',
      distanceKm: 1.2,
      drugLicenceNo: null,
      pharmacistName: null,
      merchandise: '38.00',
      delivery: '0.00',
      discount: '0.00',
      payable: '95.00',
    },
  ],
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
  payable: '95.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: null,
};

const delivered: CustomerOrder = {
  ...order,
  id: 'ord-43',
  status: 'DELIVERED',
  lines: [{ ...order.lines[0]!, requiresPrescription: false, image: null }],
};

const sparse: CustomerOrder = {
  ...order,
  id: 'ord-44',
  status: 'UNKNOWN',
  lines: [],
  pharmacies: [],
};

function renderOrders(
  homeApi = idleHomeApi({ listOrders: jest.fn(async () => orderListPayload([order])) }),
  initialRouteName: 'Home' | 'Orders' = 'Orders',
) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName={initialRouteName}>
        <Stack.Screen name="Home">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="open-orders"
              onPress={() => navigation.navigate('Orders')}
            >
              <Text>home</Text>
            </Pressable>
          )}
        </Stack.Screen>
        <Stack.Screen name="Orders" component={OrdersScreen} />
        <Stack.Screen name="OrderPlaced">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="back-placed"
              onPress={() => navigation.goBack()}
            >
              <Text>placed</Text>
            </Pressable>
          )}
        </Stack.Screen>
        <Stack.Screen name="Payment">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="back-payment"
              onPress={() => navigation.goBack()}
            >
              <Text>payment-screen</Text>
            </Pressable>
          )}
        </Stack.Screen>
        <Stack.Screen name="OrderTracking">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="back-track"
              onPress={() => navigation.goBack()}
            >
              <Text>tracking</Text>
            </Pressable>
          )}
        </Stack.Screen>
        <Stack.Screen name="Product">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="back-product"
              onPress={() => navigation.goBack()}
            >
              <Text>product-screen</Text>
            </Pressable>
          )}
        </Stack.Screen>
        <Stack.Screen name="Help">
          {({ navigation }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="back-help"
              onPress={() => navigation.goBack()}
            >
              <Text>help-screen</Text>
            </Pressable>
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { homeApi, preloadedState: signedInState() },
  );
}

describe('OrdersScreen', () => {
  it('lists orders from the API with stats and opens track, bill, and help', async () => {
    const view = renderOrders(undefined, 'Home');
    fireEvent.press(view.getByLabelText('open-orders'));
    expect(await view.findByText(ordersTitle)).toBeTruthy();
    expect(await view.findByText(orderPlacedStatusLabel(order.status))).toBeTruthy();
    expect(view.getByText(orderPlacedShortId(order.id), { exact: false })).toBeTruthy();
    expect(view.getByLabelText(ordersTabLabel('Active', 1))).toBeTruthy();
    expect(view.getByText(ordersTrust)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open Moov Cool Therapy Gel'));
    expect(await view.findByText('product-screen')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-product'));
    fireEvent.press(await view.findByLabelText('Open Moov Cool Therapy Gel photo'));
    expect(await view.findByText('product-screen')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-product'));

    fireEvent.press(
      await view.findByLabelText(`${orderPlacedStatusLabel(order.status)}. ${ordersTrack}`),
    );
    expect(await view.findByText('tracking')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-track'));

    fireEvent.press(await view.findByLabelText(ordersTrackOrder));
    expect(await view.findByText('tracking')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-track'));

    fireEvent.press(await view.findByLabelText(ordersBill));
    expect(await view.findByText('placed')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-placed'));

    fireEvent.press(await view.findByLabelText(`${ordersHelp}. ${orderPlacedShortId(order.id)}`));
    expect(await view.findByText('help-screen')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-help'));
    expect(await view.findByText(ordersRxNeeded)).toBeTruthy();
    fireEvent.press(await view.findByLabelText(ordersHelp));
    expect(await view.findByText('help-screen')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-help'));

    fireEvent.press(await view.findByLabelText(ordersAccountBack));
    expect(await view.findByText('home')).toBeTruthy();
  });

  it('opens Payment for orders still waiting on Cashfree', async () => {
    const pendingPay: CustomerOrder = {
      ...order,
      id: 'ord-pay',
      status: 'PAYMENT_PENDING',
      paymentMethod: 'UPI',
      payment: {
        provider: 'cashfree',
        status: 'PENDING',
        environment: 'sandbox',
        orderId: 'ord-pay',
        sessionId: 'session-pay',
      },
    };
    const view = renderOrders(
      idleHomeApi({ listOrders: jest.fn(async () => orderListPayload([pendingPay])) }),
    );
    expect(await view.findByText(orderPlacedStatusLabel('PAYMENT_PENDING'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(ordersBill));
    expect(await view.findByText('payment-screen')).toBeTruthy();
  });

  it('opens view order for delivered cards and covers empty tabs', async () => {
    const view = renderOrders(
      idleHomeApi({
        listOrders: jest.fn(async () => orderListPayload([order, delivered, sparse])),
      }),
    );
    expect(await view.findByLabelText(ordersTabLabel('Active', 2))).toBeTruthy();
    fireEvent.press(view.getByLabelText(ordersTabLabel('Delivered', 1)));
    expect(await view.findByLabelText(ordersViewOrder)).toBeTruthy();
    fireEvent.press(view.getByLabelText(ordersViewOrder));
    expect(await view.findByText('placed')).toBeTruthy();
    fireEvent.press(view.getByLabelText('back-placed'));

    fireEvent.press(await view.findByLabelText(ordersTabLabel('Cancelled', 0)));
    expect(await view.findByText(ordersEmptyCancelled)).toBeTruthy();
    fireEvent.press(view.getByLabelText(ordersTabLabel('All', 3)));
    expect(await view.findByText(orderPlacedStatusLabel('CONFIRMATION_PENDING'))).toBeTruthy();
    expect(view.getByText('UNKNOWN')).toBeTruthy();
    expect(view.getByText('Pharmacy')).toBeTruthy();

    const empty = renderOrders(
      idleHomeApi({ listOrders: jest.fn(async () => orderListPayload()) }),
    );
    expect(await empty.findByText(ordersEmptyActive)).toBeTruthy();
    fireEvent.press(empty.getByLabelText(ordersTabLabel('Delivered', 0)));
    expect(await empty.findByText(ordersEmptyDelivered)).toBeTruthy();

    const failing = renderOrders(
      idleHomeApi({
        listOrders: jest.fn(async () => {
          throw new Error('down');
        }),
      }),
    );
    expect(await failing.findByText('down')).toBeTruthy();
    fireEvent.press(failing.getByLabelText(ordersRetry));
    await waitFor(() => expect(failing.homeApi.listOrders).toHaveBeenCalledTimes(2));
  });

  it('groups pharmacy orders that were paid together', async () => {
    const ids = ['ord-42', 'ord-far'];
    const far: CustomerOrder = {
      ...order,
      id: 'ord-far',
      checkoutOrderIds: ids,
      pharmacies: [{ ...order.pharmacies[0]!, pharmacyId: 'ph-2', name: 'City Care' }],
    };
    const near: CustomerOrder = { ...order, checkoutOrderIds: ids };
    const view = renderOrders(
      idleHomeApi({ listOrders: jest.fn(async () => orderListPayload([near, far])) }),
    );
    expect(await view.findByText(ordersPaidOnce(2))).toBeTruthy();
    expect(view.getByText('City Care')).toBeTruthy();
    expect(view.getByText('HealthFirst Chemist')).toBeTruthy();
  });

  it('ignores a stale load after the screen unmounts', async () => {
    let release: (list: CustomerOrderList) => void = () => undefined;
    const listOrders = jest.fn(
      () =>
        new Promise<CustomerOrderList>((resolve) => {
          release = resolve;
        }),
    );
    const view = renderOrders(idleHomeApi({ listOrders }));
    expect(view.getByLabelText(ordersLoading)).toBeTruthy();
    view.unmount();
    release(orderListPayload([order]));
    await waitFor(() => expect(listOrders).toHaveBeenCalledTimes(1));
  });
});
