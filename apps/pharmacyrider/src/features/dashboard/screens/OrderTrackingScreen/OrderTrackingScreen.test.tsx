import { NavigationContainer, useNavigation } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Linking, Pressable, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { subscribeActiveRide } from '../../active-ride';
import type { RiderOrdersApi } from '../../api/orders.api';
import {
  activeOrderPharmacy,
  orderTrackingArrived,
  orderTrackingBack,
  orderTrackingCall,
  orderTrackingHelp,
  orderTrackingLoading,
  orderTrackingMissing,
  orderTrackingNavigate,
  orderTrackingPacked,
  orderTrackingPharmacist,
  orderTrackingRx,
  sosLabel,
} from '../../utils/copy';
import type { RiderStackParamList } from '../DashboardScreen/DashboardScreen';
import { OrderTrackingScreen, trackingPressStyle, tripMapTestId } from './OrderTrackingScreen';
import { arrivalTravel, tripSteps, type PharmacyTrip } from './trip';

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const orderId = '00000000-0000-4000-8000-0000000000ab';

const trip: PharmacyTrip = {
  orderId,
  status: 'RIDER_ASSIGNED',
  deliveryType: 'INSTANT',
  paymentMethod: 'COD',
  payable: '486.00',
  itemCount: 3,
  parcelCount: 1,
  requiresPrescription: true,
  pharmacy: {
    name: 'HealthFirst Chemist',
    phone: '+919800011122',
    address: '16th Main, Bengaluru',
    latitude: 12.91,
    longitude: 77.61,
  },
};

const Stack = createNativeStackNavigator<RiderStackParamList>();

function slide(slider: { props: object }, ratio: number): void {
  const width = 360;
  const travel = arrivalTravel(width);
  fireEvent(slider, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 62 } } });
  fireEvent(slider, 'responderGrant', { nativeEvent: {} });
  fireEvent(slider, 'responderGrant', { nativeEvent: { pageX: 8 } });
  fireEvent(slider, 'responderMove', { nativeEvent: { pageX: 8 + travel * ratio } });
  fireEvent(slider, 'responderRelease');
}

function Start({ target = orderId }: { target?: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open tracking"
      onPress={() => navigation.navigate('OrderTracking', { orderId: target })}
    >
      <Text>Start</Text>
    </Pressable>
  );
}

function renderTrip(
  orders: RiderOrdersApi,
  options?: {
    token?: string;
    omitToken?: boolean;
    openUrl?: (url: string) => Promise<unknown>;
    target?: string;
  },
) {
  return render(
    <SafeAreaProvider initialMetrics={tall}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Tabs">{() => <Start target={options?.target} />}</Stack.Screen>
          <Stack.Screen name="OrderTracking">
            {() => (
              <OrderTrackingScreen
                {...(options?.omitToken ? {} : { token: options?.token ?? 'token' })}
                orders={orders}
                {...(options?.openUrl ? { openUrl: options.openUrl } : {})}
              />
            )}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
  );
}

function orders(read: RiderOrdersApi['read'], arrive?: RiderOrdersApi['arrive']): RiderOrdersApi {
  return {
    active: async () => null,
    read,
    arrive: arrive ?? (async () => trip),
  };
}

describe('OrderTrackingScreen', () => {
  it('shows the pharmacy step and returns home', async () => {
    expect(trackingPressStyle({ opacity: 1 }, { pressed: false })).toEqual(
      expect.arrayContaining([{ opacity: 1 }]),
    );
    expect(trackingPressStyle({ opacity: 1 }, { pressed: true })).toEqual(
      expect.arrayContaining([{ opacity: 0.72 }]),
    );
    let finish: (value: PharmacyTrip) => void = () => undefined;
    const read = jest.fn(
      () =>
        new Promise<PharmacyTrip>((resolve) => {
          finish = resolve;
        }),
    );
    const view = renderTrip(orders(read));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(view.getByText(orderTrackingLoading)).toBeTruthy();
    await act(async () => {
      finish(trip);
    });
    expect(view.getByRole('header', { name: tripSteps[0] })).toBeTruthy();
    expect(view.getByText('MM-0000AB · Express')).toBeTruthy();
    expect(view.getByLabelText('Step 1 of 4, Go to pharmacy')).toBeTruthy();
    expect(view.getByText('HealthFirst Chemist')).toBeTruthy();
    expect(view.getByText('16th Main, Bengaluru')).toBeTruthy();
    expect(view.getByText('HF')).toBeTruthy();
    expect(view.getByText(orderTrackingRx)).toBeTruthy();
    expect(view.getByText('COLLECT ₹486')).toBeTruthy();
    expect(view.getByText(orderTrackingPharmacist)).toBeTruthy();
    expect(view.getByText('#0000AB')).toBeTruthy();
    expect(view.getByText('1 parcel · 3 items')).toBeTruthy();
    expect(view.getByText(orderTrackingPacked)).toBeTruthy();
    expect(view.getByTestId(tripMapTestId)).toBeTruthy();
    fireEvent(view.getByLabelText(orderTrackingHelp), 'pressIn');
    fireEvent.press(view.getByLabelText(orderTrackingHelp));
    fireEvent.press(view.getByLabelText(sosLabel));
    fireEvent.press(view.getByLabelText(orderTrackingBack));
    expect(view.getByText('Start')).toBeTruthy();
  });

  it('opens the store and maps through Linking', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const view = renderTrip(orders(async () => trip));
    fireEvent.press(view.getByLabelText('Open tracking'));
    fireEvent.press(await view.findByLabelText(orderTrackingCall));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    await act(async () => undefined);
    expect(openURL).toHaveBeenCalledWith('tel:%2B919800011122');
    expect(openURL).toHaveBeenCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=12.91,77.61',
    );
    openURL.mockRestore();
  });

  it('calls the pharmacy and opens Google Maps', async () => {
    const openUrl = jest.fn(async () => undefined);
    const view = renderTrip(
      orders(async () => trip),
      { openUrl },
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    fireEvent.press(await view.findByLabelText(orderTrackingCall));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    await act(async () => undefined);
    expect(openUrl).toHaveBeenCalledWith('tel:%2B919800011122');
    expect(openUrl).toHaveBeenCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=12.91,77.61',
    );
  });

  it('keeps a refused map link on the screen', async () => {
    const openUrl = jest.fn(async () => Promise.reject(new Error('Maps is unavailable')));
    const view = renderTrip(
      orders(async () => trip),
      { openUrl },
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    fireEvent.press(await view.findByLabelText(orderTrackingNavigate));
    expect(await view.findByText('Maps is unavailable')).toBeTruthy();
  });

  it('marks arrival and moves the stepper to collect order', async () => {
    const heard = jest.fn();
    const stop = subscribeActiveRide(heard);
    let finish: (value: PharmacyTrip) => void = () => undefined;
    const arrive = jest.fn(
      () =>
        new Promise<PharmacyTrip>((resolve) => {
          finish = resolve;
        }),
    );
    const view = renderTrip(orders(async () => trip, arrive));
    fireEvent.press(view.getByLabelText('Open tracking'));
    const slider = await view.findByLabelText(orderTrackingArrived);
    expect(slider.props.onStartShouldSetResponder()).toBe(true);
    expect(slider.props.onStartShouldSetResponderCapture()).toBe(true);
    expect(slider.props.onMoveShouldSetResponder()).toBe(true);
    expect(slider.props.onMoveShouldSetResponderCapture()).toBe(true);
    expect(slider.props.onResponderTerminationRequest()).toBe(false);
    slide(slider, 0.2);
    fireEvent(slider, 'responderTerminate');
    expect(arrive).not.toHaveBeenCalled();
    slide(slider, 1);
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(slider.props.onStartShouldSetResponder()).toBe(false);
    expect(slider.props.onStartShouldSetResponderCapture()).toBe(false);
    expect(slider.props.onMoveShouldSetResponder()).toBe(false);
    expect(slider.props.onMoveShouldSetResponderCapture()).toBe(false);
    fireEvent(slider, 'responderGrant', { nativeEvent: { pageX: 4 } });
    fireEvent(slider, 'responderMove', { nativeEvent: { pageX: 400 } });
    fireEvent(slider, 'responderRelease');
    expect(arrive).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish({ ...trip, status: 'RIDER_ARRIVED_PHARMACY' });
    });
    expect(view.getByRole('header', { name: tripSteps[1] })).toBeTruthy();
    expect(view.queryByLabelText(orderTrackingArrived)).toBeNull();
    expect(heard).toHaveBeenCalled();
    expect(view.getByLabelText('Step 2 of 4, Collect order')).toBeTruthy();
    stop();
  });

  it('shows an arrival failure and a missing order', async () => {
    const arrive = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already moved')),
    );
    const failed = renderTrip(orders(async () => trip, arrive));
    fireEvent.press(failed.getByLabelText('Open tracking'));
    slide(await failed.findByLabelText(orderTrackingArrived), 1);
    expect(await failed.findByText('Already moved')).toBeTruthy();

    const refused = renderTrip(
      orders(async () => Promise.reject(new ApiError(404, 'Not found', 'Order was not found'))),
    );
    fireEvent.press(refused.getByLabelText('Open tracking'));
    expect(await refused.findByText('Order was not found')).toBeTruthy();

    const signedOut = renderTrip(
      orders(async () => trip),
      { omitToken: true },
    );
    fireEvent.press(signedOut.getByLabelText('Open tracking'));
    expect(signedOut.getByText(orderTrackingMissing)).toBeTruthy();
  });

  it('draws a stop without a phone, a pin, or a prescription', async () => {
    const sparse: PharmacyTrip = {
      ...trip,
      status: 'RIDER_ON_THE_WAY',
      deliveryType: 'STANDARD',
      paymentMethod: 'UPI',
      requiresPrescription: false,
      pharmacy: {
        name: '',
        phone: null,
        address: '',
        latitude: null,
        longitude: null,
      },
    };
    const view = renderTrip(orders(async () => sparse));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByText(activeOrderPharmacy)).toBeTruthy();
    expect(view.getByText('MM-0000AB · Standard')).toBeTruthy();
    expect(view.getByRole('header', { name: tripSteps[2] })).toBeTruthy();
    expect(view.queryByText(orderTrackingRx)).toBeNull();
    expect(view.queryByText('COLLECT ₹486')).toBeNull();
    expect(view.queryByTestId(tripMapTestId)).toBeNull();
    expect(view.getByLabelText(orderTrackingCall).props.accessibilityState).toEqual({
      disabled: true,
    });
    expect(view.getByLabelText(orderTrackingNavigate).props.accessibilityState).toEqual({
      disabled: true,
    });
    fireEvent.press(view.getByLabelText(orderTrackingCall));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
  });

  it('draws the rider and the pharmacy when a fix is already known', async () => {
    jest.mocked(readCurrentPin).mockResolvedValueOnce({ latitude: 12.9, longitude: 77.6 });
    const view = renderTrip(orders(async () => trip));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByLabelText('12.9,77.6 to 12.91,77.61')).toBeTruthy();
  });

  it('ignores a fix that arrives after the screen closes', async () => {
    let finishPin: (pin: { latitude: number; longitude: number } | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishPin = resolve;
        }),
    );
    let finish: (value: PharmacyTrip) => void = () => undefined;
    const read = jest.fn(
      () =>
        new Promise<PharmacyTrip>((resolve) => {
          finish = resolve;
        }),
    );
    const half: PharmacyTrip = {
      ...trip,
      pharmacy: { ...trip.pharmacy, latitude: 12.91, longitude: null },
    };
    const view = renderTrip(orders(read));
    fireEvent.press(view.getByLabelText('Open tracking'));
    view.unmount();
    await act(async () => {
      finish(trip);
    });

    let fail: (error: Error) => void = () => undefined;
    const refuse = jest.fn(
      () =>
        new Promise<PharmacyTrip>((_resolve, reject) => {
          fail = reject;
        }),
    );
    const dropped = renderTrip(orders(refuse));
    fireEvent.press(dropped.getByLabelText('Open tracking'));
    dropped.unmount();
    await act(async () => {
      fail(new Error('late'));
    });

    const later = renderTrip(orders(async () => trip));
    fireEvent.press(later.getByLabelText('Open tracking'));
    await later.findByText('HealthFirst Chemist');
    later.unmount();
    await act(async () => {
      finishPin({ latitude: 12.9, longitude: 77.6 });
    });

    const partial = renderTrip(orders(async () => half));
    fireEvent.press(partial.getByLabelText('Open tracking'));
    expect(await partial.findByText('HealthFirst Chemist')).toBeTruthy();
    expect(partial.queryByTestId(tripMapTestId)).toBeNull();
  });
});
