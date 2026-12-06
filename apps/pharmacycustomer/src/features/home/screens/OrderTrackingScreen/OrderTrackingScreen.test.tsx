jest.mock('../../api/tracking', () => ({
  createTrackingApi: () => ({
    snapshot: async () => ({
      status: 'ASSIGNING_RIDER',
      latitude: null,
      longitude: null,
      distanceMeters: null,
      durationSeconds: null,
    }),
    watch: () => () => undefined,
  }),
}));

import { act, fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { renderWithStore, signedInState } from '../../../../../test/render';
import { accountBack } from '../../../profile/utils/copy';
import type { TrackingApi, TrackingEnd } from '../../api/tracking';
import {
  orderPlacedShortId,
  orderTrackingCancelled,
  orderTrackingDelivered,
  orderTrackingDistance,
  orderTrackingEta,
  orderTrackingExpired,
  orderTrackingStub,
  orderTrackingTitle,
} from '../../utils/copy';
import { OrderTrackingScreen } from './OrderTrackingScreen';

const Stack = createNativeStackNavigator();

describe('OrderTrackingScreen', () => {
  it('shows the tracking stub and goes back', () => {
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderTracking">
          <Stack.Screen name="Home" component={() => <Text>home</Text>} />
          <Stack.Screen
            name="OrderTracking"
            component={OrderTrackingScreen}
            initialParams={{ orderId: 'ord-42' }}
          />
        </Stack.Navigator>
      </NavigationContainer>,
    );
    expect(view.getByText(orderTrackingTitle)).toBeTruthy();
    expect(view.getByText(orderPlacedShortId('ord-42'))).toBeTruthy();
    expect(view.getByText(orderTrackingStub)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
  });

  it('follows the rider until the order ends', async () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    const view = renderLive(client('RIDER_ASSIGNED'));
    expect(await view.findByText(orderTrackingDistance(100) ?? '')).toBeTruthy();
    expect(await view.findByText(orderTrackingEta(30) ?? '')).toBeTruthy();
    Platform.OS = os;

    const partial = renderLive({
      snapshot: async () => ({
        status: 'RIDER_ASSIGNED',
        latitude: 1,
        longitude: null,
        distanceMeters: null,
        durationSeconds: null,
      }),
      watch: () => () => undefined,
    });
    expect(await partial.findByText(orderTrackingStub)).toBeTruthy();

    const delivered = renderLive(client('DELIVERED'));
    expect(await delivered.findByText(orderTrackingDelivered)).toBeTruthy();
    const cancelled = renderLive(client('CANCELLED'));
    expect(await cancelled.findByText(orderTrackingCancelled)).toBeTruthy();
    const expired = renderLive(client('RIDER_ON_THE_WAY', 'expired'));
    expect(await expired.findByText(orderTrackingExpired)).toBeTruthy();

    const failing = renderLive({
      snapshot: async () => {
        throw new Error('missing');
      },
      watch: () => () => undefined,
    });
    expect(await failing.findByText(orderTrackingStub)).toBeTruthy();

    let finish: (value: Awaited<ReturnType<TrackingApi['snapshot']>>) => void = () => undefined;
    const late = renderLive({
      snapshot: () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
      watch: () => () => undefined,
    });
    late.unmount();
    await act(async () => {
      finish({
        status: 'RIDER_ASSIGNED',
        latitude: 1,
        longitude: 2,
        distanceMeters: null,
        durationSeconds: null,
      });
    });
  });
});

function client(status: string, end?: TrackingEnd): TrackingApi {
  return {
    async snapshot() {
      return {
        status,
        latitude: 12.2,
        longitude: 77.3,
        distanceMeters: 100,
        durationSeconds: 30,
      };
    },
    watch(_token, _orderId, onFix, onEnd) {
      onFix({ latitude: 12.2, longitude: 77.3, distanceMeters: 100, durationSeconds: 30 });
      if (end) onEnd(end);
      return () => undefined;
    },
  };
}

function renderLive(tracking: TrackingApi) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName="OrderTracking">
        <Stack.Screen name="Home" component={() => <Text>home</Text>} />
        <Stack.Screen name="OrderTracking" initialParams={{ orderId: 'ord-42' }}>
          {() => <OrderTrackingScreen tracking={tracking} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedInState() },
  );
}
