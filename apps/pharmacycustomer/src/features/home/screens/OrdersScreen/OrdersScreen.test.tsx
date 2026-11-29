import { fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';
import { Pressable } from 'react-native';

import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { CustomerOrder } from '../../types/order-detail';
import { accountBack } from '../../../profile/utils/copy';
import {
  orderPlacedShortId,
  orderPlacedStatusLabel,
  ordersEmpty,
  ordersLoading,
  ordersRetry,
  ordersTitle,
} from '../../utils/copy';
import { OrdersScreen } from './OrdersScreen';

const Stack = createNativeStackNavigator();

const order: CustomerOrder = {
  id: 'ord-42',
  status: 'CONFIRMATION_PENDING',
  paymentMethod: 'COD',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: null,
  lines: [],
  pharmacies: [],
  address: null,
  deliveryInstructions: null,
  eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
  reward: { earned: 0, walletBalance: 0 },
  currency: 'INR',
  merchandise: '0.00',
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
};

function renderOrders(
  homeApi = idleHomeApi({ listOrders: jest.fn(async () => [order]) }),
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
              accessibilityLabel={accountBack}
              onPress={() => navigation.goBack()}
            >
              <Text>placed</Text>
            </Pressable>
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { homeApi, preloadedState: signedInState() },
  );
}

describe('OrdersScreen', () => {
  it('lists orders from the API and opens one', async () => {
    const view = renderOrders(undefined, 'Home');
    fireEvent.press(view.getByLabelText('open-orders'));
    expect(await view.findByText(ordersTitle)).toBeTruthy();
    expect(await view.findByText(orderPlacedShortId(order.id))).toBeTruthy();
    fireEvent.press(
      view.getByLabelText(
        `${orderPlacedShortId(order.id)}. ${orderPlacedStatusLabel(order.status)}`,
      ),
    );
    expect(await view.findByText('placed')).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    expect(await view.findByText(ordersTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    expect(await view.findByText('home')).toBeTruthy();
  });

  it('shows empty and failed states', async () => {
    const empty = renderOrders(idleHomeApi({ listOrders: jest.fn(async () => []) }));
    expect(await empty.findByText(ordersEmpty)).toBeTruthy();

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

  it('ignores a stale load after the screen unmounts', async () => {
    let release: (orders: CustomerOrder[]) => void = () => undefined;
    const listOrders = jest.fn(
      () =>
        new Promise<CustomerOrder[]>((resolve) => {
          release = resolve;
        }),
    );
    const view = renderOrders(idleHomeApi({ listOrders }));
    expect(view.getByLabelText(ordersLoading)).toBeTruthy();
    view.unmount();
    release([order]);
    await waitFor(() => expect(listOrders).toHaveBeenCalledTimes(1));
  });
});
