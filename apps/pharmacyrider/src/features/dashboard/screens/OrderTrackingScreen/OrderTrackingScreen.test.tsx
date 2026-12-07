import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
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
  handoverCheckOtp,
  handoverCheckPhoto,
  handoverCheckPhotoId,
  handoverCheckReceiver,
  orderTrackingArrivedCustomer,
  orderTrackingCall,
  orderTrackingCallCustomer,
  orderTrackingCustomer,
  orderTrackingCustomerNote,
  orderTrackingCustomerProblem,
  orderTrackingDelivered,
  orderTrackingHandover,
  orderTrackingHandoverPhoto,
  orderTrackingIdAadhaar,
  orderTrackingIdDigits,
  orderTrackingIdLicence,
  orderTrackingIdMatch,
  orderTrackingIdVoter,
  orderTrackingOtp,
  orderTrackingOtpHint,
  orderTrackingOtpMissing,
  orderTrackingOtpWrong,
  orderTrackingPaid,
  orderTrackingPaidChip,
  orderTrackingPaidHint,
  orderTrackingPhotoId,
  orderTrackingReceiver,
  orderTrackingReceiverFamily,
  orderTrackingReceiverHint,
  orderTrackingReceiverName,
  orderTrackingTake,
  orderTrackingCameraDenied,
  orderTrackingChecks,
  orderTrackingHelp,
  orderTrackingLoading,
  orderTrackingMissing,
  orderTrackingNavigate,
  orderTrackingPacked,
  orderTrackingPharmacist,
  orderTrackingPhoto,
  orderTrackingPicked,
  orderTrackingProblem,
  orderTrackingRx,
  orderTrackingRxCarry,
  orderTrackingSeal,
  sosLabel,
  contactSupport,
  helpBack,
  helpTitle,
  issuesTitle,
} from '../../utils/copy';
import type { RiderStackParamList } from '../DashboardScreen/DashboardScreen';
import { HelpScreen } from '../HelpScreen/HelpScreen';
import { IssuesScreen } from '../HelpScreen/IssuesScreen';
import { OrderTrackingScreen, trackingPressStyle, tripMapTestId } from './OrderTrackingScreen';
import { trackingStyles } from './OrderTrackingScreen.styles';
import { confirmPickup } from './PickupChecks';
import { arrivalTravel, emptyDrop, tripSteps, type PharmacyTrip, type TripDrop } from './trip';

jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

beforeEach(() => {
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ status: 'granted' } as never);
  jest
    .mocked(ImagePicker.launchCameraAsync)
    .mockResolvedValue({ canceled: true, assets: [] } as never);
});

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
  drop: emptyDrop,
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

function HelpRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return (
    <HelpScreen
      onBack={() => navigation.goBack()}
      onSupport={() => navigation.navigate('Issues')}
    />
  );
}

function IssuesRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return <IssuesScreen token="" onBack={() => navigation.goBack()} onOpen={() => undefined} />;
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
    emergencyPhone?: string;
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
                emergencyPhone={options?.emergencyPhone}
                {...(options?.openUrl ? { openUrl: options.openUrl } : {})}
              />
            )}
          </Stack.Screen>
          <Stack.Screen name="Help" component={HelpRoute} />
          <Stack.Screen name="Issues" component={IssuesRoute} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
  );
}

function orders(
  read: RiderOrdersApi['read'],
  arrive?: RiderOrdersApi['arrive'],
  onTheWay?: RiderOrdersApi['onTheWay'],
  arriveCustomer?: RiderOrdersApi['arriveCustomer'],
  deliver?: RiderOrdersApi['deliver'],
  verifyOtp?: RiderOrdersApi['verifyOtp'],
): RiderOrdersApi {
  return {
    active: async () => null,
    read,
    arrive: arrive ?? (async () => trip),
    onTheWay: onTheWay ?? (async () => ({ ...trip, status: 'RIDER_ON_THE_WAY' })),
    arriveCustomer: arriveCustomer ?? (async () => ({ ...trip, status: 'RIDER_ARRIVED_CUSTOMER' })),
    verifyOtp: verifyOtp ?? jest.fn(async () => undefined),
    collect: jest.fn(async () => ({ status: 'PAID' as const, qrcode: null })),
    deliver: deliver ?? jest.fn(async () => ({ ...trip, status: 'DELIVERED' })),
    parcelPhoto: jest.fn(async () => undefined),
  };
}

describe('OrderTrackingScreen', () => {
  it('shows the pharmacy step and returns home', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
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
    const view = renderTrip(orders(read), { emergencyPhone: '+919845012345' });
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(view.getByText(orderTrackingLoading)).toBeTruthy();
    await act(async () => {
      finish(trip);
    });
    expect(view.getByRole('header', { name: tripSteps[0] })).toBeTruthy();
    expect(view.getByText('MM-000000 · Express')).toBeTruthy();
    expect(view.getByLabelText('Step 1 of 4, Go to pharmacy')).toBeTruthy();
    expect(view.getByText('HealthFirst Chemist')).toBeTruthy();
    expect(view.getByText('16th Main, Bengaluru')).toBeTruthy();
    expect(view.getByText('HF')).toBeTruthy();
    expect(view.getByText(orderTrackingRx)).toBeTruthy();
    expect(view.getByText('COLLECT ₹486')).toBeTruthy();
    expect(view.getByText(orderTrackingPharmacist)).toBeTruthy();
    expect(view.getByText('#000000')).toBeTruthy();
    expect(view.getByText('1 parcel · 3 items')).toBeTruthy();
    expect(view.getByText(orderTrackingPacked)).toBeTruthy();
    expect(view.getByTestId(tripMapTestId)).toBeTruthy();
    const pick = jest.fn();
    confirmPickup(null, pick);
    confirmPickup('', pick);
    confirmPickup('AQID', pick);
    expect(pick).toHaveBeenCalledTimes(1);
    expect(pick).toHaveBeenCalledWith('AQID');
    fireEvent(view.getByLabelText(orderTrackingHelp), 'pressIn');
    fireEvent.press(view.getByLabelText(orderTrackingHelp));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(contactSupport));
    expect(view.getByText(issuesTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    fireEvent.press(view.getByLabelText(sosLabel));
    await act(async () => undefined);
    expect(openURL).toHaveBeenCalledWith('tel:%2B919845012345');
    openURL.mockRestore();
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

  it('collects the parcel once the seal is confirmed and photographed', async () => {
    const heard = jest.fn();
    const stop = subscribeActiveRide(heard);
    let finish: (value: PharmacyTrip) => void = () => undefined;
    const onTheWay = jest.fn(
      () =>
        new Promise<PharmacyTrip>((resolve) => {
          finish = resolve;
        }),
    );
    const arrived: PharmacyTrip = { ...trip, status: 'RIDER_ARRIVED_PHARMACY' };
    const api = orders(async () => arrived, undefined, onTheWay);
    const view = renderTrip(api);
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByRole('header', { name: tripSteps[1] })).toBeTruthy();
    expect(view.getByText(orderTrackingChecks)).toBeTruthy();
    expect(view.getByText('0 of 2 done')).toBeTruthy();
    expect(view.getByText(orderTrackingRxCarry)).toBeTruthy();
    expect(view.queryByText('Match order ID')).toBeNull();
    expect(view.queryByText('Pharmacist confirms')).toBeNull();
    expect(view.queryByTestId(tripMapTestId)).toBeNull();
    expect(view.queryByLabelText(orderTrackingArrived)).toBeNull();
    expect(view.getByTestId('trip-step-0').props.style).toEqual([
      trackingStyles.step,
      trackingStyles.stepDone,
      null,
    ]);
    expect(view.getByTestId('trip-step-1').props.style).toEqual([
      trackingStyles.step,
      null,
      trackingStyles.stepOn,
    ]);
    const slider = view.getByLabelText(orderTrackingPicked);
    expect(slider.props.accessibilityState).toEqual({ disabled: true });
    expect(slider.props.onStartShouldSetResponder()).toBe(false);
    slide(slider, 1);
    fireEvent.press(view.getByLabelText(orderTrackingProblem));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(view.getByText(orderTrackingChecks)).toBeTruthy();
    fireEvent(view.getByLabelText(orderTrackingProblem), 'pressIn');
    expect(onTheWay).not.toHaveBeenCalled();

    fireEvent.press(view.getByRole('checkbox', { name: orderTrackingSeal }));
    expect(
      view.getByRole('checkbox', { name: orderTrackingSeal }).props.accessibilityState,
    ).toEqual({ checked: true });
    expect(view.getByText('1 of 2 done')).toBeTruthy();
    slide(view.getByLabelText(orderTrackingPicked), 1);
    expect(onTheWay).not.toHaveBeenCalled();

    fireEvent.press(view.getByLabelText(orderTrackingPhoto));
    await act(async () => undefined);
    expect(view.queryByText(orderTrackingCameraDenied)).toBeNull();
    expect(onTheWay).not.toHaveBeenCalled();

    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    fireEvent.press(view.getByLabelText(orderTrackingPhoto));
    expect(await view.findByText(orderTrackingCameraDenied)).toBeTruthy();

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://parcel.jpg', base64: 'AQID' }],
    } as never);
    fireEvent.press(view.getByLabelText(orderTrackingPhoto));
    expect(await view.findByText('2 of 2 done')).toBeTruthy();
    expect(view.queryByText(orderTrackingCameraDenied)).toBeNull();
    const open = view.getByLabelText(orderTrackingPicked);
    expect(open.props.accessibilityState).toEqual({ disabled: false });
    expect(open.props.onStartShouldSetResponder()).toBe(true);
    slide(open, 0.2);
    expect(onTheWay).not.toHaveBeenCalled();
    await act(async () => {
      slide(open, 1);
    });
    expect(api.parcelPhoto).toHaveBeenCalledWith('token', orderId, 'AQID');
    expect(onTheWay).toHaveBeenCalledTimes(1);
    expect(open.props.onStartShouldSetResponder()).toBe(false);
    await act(async () => {
      finish({ ...arrived, status: 'RIDER_ON_THE_WAY' });
    });
    expect(view.getByRole('header', { name: tripSteps[2] })).toBeTruthy();
    expect(view.queryByLabelText(orderTrackingPicked)).toBeNull();
    expect(view.getByTestId(tripMapTestId)).toBeTruthy();
    expect(view.getByTestId('trip-step-1').props.style).toEqual([
      trackingStyles.step,
      trackingStyles.stepDone,
      null,
    ]);
    expect(heard).toHaveBeenCalled();
    stop();
  });

  it('hides the prescription note when the parcel is not an Rx order', async () => {
    const arrived: PharmacyTrip = {
      ...trip,
      status: 'RIDER_ARRIVED_PHARMACY',
      requiresPrescription: false,
      paymentMethod: 'UPI',
    };
    const view = renderTrip(orders(async () => arrived));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByText(orderTrackingChecks)).toBeTruthy();
    expect(view.queryByText(orderTrackingRxCarry)).toBeNull();
    expect(view.queryByText(orderTrackingRx)).toBeNull();
  });

  it('shows a pickup failure', async () => {
    const onTheWay = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already on the way')),
    );
    const arrived: PharmacyTrip = { ...trip, status: 'RIDER_ARRIVED_PHARMACY' };
    const view = renderTrip(orders(async () => arrived, undefined, onTheWay));
    fireEvent.press(view.getByLabelText('Open tracking'));
    fireEvent.press(await view.findByRole('checkbox', { name: orderTrackingSeal }));
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://parcel.jpg', base64: 'AQID' }],
    } as never);
    fireEvent.press(view.getByLabelText(orderTrackingPhoto));
    expect(await view.findByText('2 of 2 done')).toBeTruthy();
    await act(async () => {
      slide(view.getByLabelText(orderTrackingPicked), 1);
    });
    expect(await view.findByText('Already on the way')).toBeTruthy();
  });

  it('names a pharmacy that has not sent a store or an address', async () => {
    const blank: PharmacyTrip = {
      ...trip,
      pharmacy: { name: '', phone: null, address: '', latitude: null, longitude: null },
    };
    const view = renderTrip(orders(async () => blank));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByText(activeOrderPharmacy)).toBeTruthy();
    expect(view.queryByText('16th Main, Bengaluru')).toBeNull();
    expect(view.getByLabelText(orderTrackingCall).props.accessibilityState).toEqual({
      disabled: true,
    });
    expect(view.getByLabelText(orderTrackingNavigate).props.accessibilityState).toEqual({
      disabled: true,
    });
    fireEvent.press(view.getByLabelText(orderTrackingCall));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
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
    jest.mocked(readCurrentPin).mockResolvedValueOnce({ latitude: 12.9, longitude: 77.6 });
    const view = renderTrip(
      orders(
        async () => sparse,
        undefined,
        undefined,
        async () => ({ ...sparse, status: 'RIDER_ARRIVED_CUSTOMER' }),
      ),
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByText(orderTrackingCustomer)).toBeTruthy();
    expect(await view.findByLabelText('12.9,77.6')).toBeTruthy();
    expect(view.getByText('MM-000000 · Standard')).toBeTruthy();
    expect(view.getByRole('header', { name: tripSteps[2] })).toBeTruthy();
    expect(view.queryByText(orderTrackingRx)).toBeNull();
    expect(view.queryByText('COLLECT ₹486')).toBeNull();
    expect(view.getByLabelText(orderTrackingCallCustomer).props.accessibilityState).toEqual({
      disabled: true,
    });
    expect(view.getByLabelText(orderTrackingNavigate).props.accessibilityState).toEqual({
      disabled: true,
    });
    fireEvent.press(view.getByLabelText(orderTrackingCallCustomer));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    const arrived = view.getByLabelText(orderTrackingArrivedCustomer);
    await act(async () => {
      slide(arrived, 1);
    });
    expect(await view.findByRole('header', { name: tripSteps[3] })).toBeTruthy();
    expect(view.queryByTestId(tripMapTestId)).toBeNull();
    expect(view.queryByText(orderTrackingPaidChip)).toBeNull();
    expect(view.queryByText(orderTrackingPaid('₹486'))).toBeNull();
    expect(view.queryByText(orderTrackingRx)).toBeNull();
    expect(view.queryByLabelText(handoverCheckPhotoId)).toBeNull();
    expect(view.getByText(orderTrackingOtp)).toBeTruthy();
    expect(view.queryByText(orderTrackingReceiver)).toBeNull();
    fireEvent.press(view.getByLabelText(orderTrackingCallCustomer));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    expect(view.getByLabelText(orderTrackingDelivered).props.accessibilityState).toEqual({
      disabled: true,
    });
    slide(view.getByLabelText(orderTrackingDelivered), 1);
    expect(view.getByRole('header', { name: tripSteps[3] })).toBeTruthy();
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

  it('maps the rider to the customer and calls that drop', async () => {
    const drop: TripDrop = {
      name: 'Lakshmi R.',
      phone: '+919800011122',
      address: '#42, 2nd Cross, Kuvempu Nagar, BTM 2nd Stage',
      landmark: 'Opp. Ganesha temple',
      note: 'Ring the bell twice. Elderly parent at home.',
      latitude: 12.95,
      longitude: 77.62,
    };
    jest.mocked(readCurrentPin).mockResolvedValueOnce({ latitude: 12.9, longitude: 77.6 });
    jest.mocked(Location.geocodeAsync).mockClear();
    const openUrl = jest.fn(async () => undefined);
    const view = renderTrip(
      orders(async () => ({ ...trip, status: 'RIDER_ON_THE_WAY', drop })),
      {
        openUrl,
      },
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByLabelText('12.9,77.6 to 12.95,77.62')).toBeTruthy();
    expect(Location.geocodeAsync).not.toHaveBeenCalled();
    expect(view.getByText('Lakshmi R.')).toBeTruthy();
    expect(view.getByText(drop.address)).toBeTruthy();
    expect(view.getByText('Landmark: Opp. Ganesha temple')).toBeTruthy();
    expect(view.getByText(orderTrackingCustomerNote)).toBeTruthy();
    expect(view.getByText('Ring the bell twice. Elderly parent at home.')).toBeTruthy();
    expect(view.getByText(orderTrackingRx)).toBeTruthy();
    expect(view.getByText('COLLECT ₹486')).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingCallCustomer));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    await act(async () => undefined);
    expect(openUrl).toHaveBeenCalledWith('tel:%2B919800011122');
    expect(openUrl).toHaveBeenCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=12.95,77.62',
    );
  });

  it('geocodes the street address onto the map', async () => {
    const drop: TripDrop = {
      ...emptyDrop,
      name: 'Lakshmi R.',
      address: '#42, 2nd Cross, BTM',
      landmark: 'Opp. Ganesha temple',
    };
    jest.mocked(readCurrentPin).mockResolvedValue(null);
    jest
      .mocked(Location.geocodeAsync)
      .mockResolvedValueOnce([{ latitude: 12.92, longitude: 77.6 }] as never);
    const view = renderTrip(orders(async () => ({ ...trip, status: 'RIDER_ON_THE_WAY', drop })));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByLabelText('12.92,77.6')).toBeTruthy();
    expect(Location.geocodeAsync).toHaveBeenCalledWith('#42, 2nd Cross, BTM, Opp. Ganesha temple');
    expect(view.queryByText(orderTrackingCustomerNote)).toBeNull();
  });

  it('ignores a customer pin that arrives after the screen closes', async () => {
    let finishPin: (pin: { latitude: number; longitude: number } | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishPin = resolve;
        }),
    );
    let finishGeo: (hits: { latitude: number; longitude: number }[]) => void = () => undefined;
    jest.mocked(Location.geocodeAsync).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishGeo = resolve as (hits: { latitude: number; longitude: number }[]) => void;
        }),
    );
    const drop: TripDrop = { ...emptyDrop, address: 'BTM 2nd Stage' };
    const view = renderTrip(orders(async () => ({ ...trip, status: 'RIDER_ON_THE_WAY', drop })));
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(await view.findByLabelText('12.9165,77.6101')).toBeTruthy();
    view.unmount();
    await act(async () => {
      finishPin({ latitude: 12.9, longitude: 77.6 });
      finishGeo([{ latitude: 12.92, longitude: 77.61 }]);
    });
  });

  it('hands a paid prescription to the customer one check at a time', async () => {
    const drop: TripDrop = {
      name: 'Lakshmi R.',
      phone: '+919800011122',
      address: '#42, 2nd Cross, Kuvempu Nagar, BTM 2nd Stage',
      landmark: 'Opp. Ganesha temple',
      note: 'Ring the bell twice. Elderly parent at home.',
      latitude: 12.95,
      longitude: 77.62,
    };
    const openUrl = jest.fn(async () => undefined);
    const paying = { ...trip, status: 'RIDER_ON_THE_WAY', paymentMethod: 'UPI', drop };
    let releaseVerify: () => void = () => undefined;
    let rejectVerify: (error: Error) => void = () => undefined;
    const verifyOtp = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            releaseVerify = () => resolve(undefined);
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectVerify = reject;
          }),
      )
      .mockImplementationOnce(() => new Promise(() => undefined))
      .mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Delivery OTP is incorrect'))
      .mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Delivery OTP is locked'))
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(undefined);
    const deliver = jest
      .fn()
      .mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Delivery OTP is incorrect'))
      .mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Delivery OTP is locked'))
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue({ ...paying, status: 'DELIVERED' });
    const view = renderTrip(
      orders(
        async () => paying,
        undefined,
        undefined,
        async () => ({ ...paying, status: 'RIDER_ARRIVED_CUSTOMER' }),
        deliver,
        verifyOtp,
      ),
      { openUrl },
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    const arrived = await view.findByLabelText(orderTrackingArrivedCustomer);
    await act(async () => {
      slide(arrived, 1);
    });
    expect(await view.findByRole('header', { name: tripSteps[3] })).toBeTruthy();
    expect(view.queryByTestId(tripMapTestId)).toBeNull();
    expect(view.getByTestId('trip-step-2').props.style).toEqual([
      trackingStyles.step,
      trackingStyles.stepDone,
      null,
    ]);
    expect(view.getByTestId('trip-step-3').props.style).toEqual([
      trackingStyles.step,
      null,
      trackingStyles.stepOn,
    ]);
    expect(view.getByText(orderTrackingRx)).toBeTruthy();
    expect(view.queryByText(orderTrackingPaid('₹486'))).toBeNull();
    expect(view.queryByText(orderTrackingPaidHint)).toBeNull();
    expect(view.queryByText('COLLECT ₹486')).toBeNull();
    expect(view.getByText('Lakshmi R.')).toBeTruthy();
    expect(view.getByText(drop.address)).toBeTruthy();
    expect(view.getByText('Landmark: Opp. Ganesha temple')).toBeTruthy();
    expect(view.getByText(orderTrackingCustomerNote)).toBeTruthy();
    expect(view.getByText(drop.note ?? '')).toBeTruthy();
    expect(view.getByText(orderTrackingHandover)).toBeTruthy();
    expect(view.getByText('0 of 4 done')).toBeTruthy();
    expect(view.getByText(orderTrackingOtpHint)).toBeTruthy();
    expect(view.queryByText(orderTrackingReceiver)).toBeNull();
    expect(view.queryByText(orderTrackingPhotoId)).toBeNull();
    expect(view.queryByText(orderTrackingHandoverPhoto)).toBeNull();
    expect(view.getByLabelText(orderTrackingDelivered).props.accessibilityState).toEqual({
      disabled: true,
    });
    expect(view.getByLabelText(handoverCheckPhoto).props.accessibilityState).toEqual({
      disabled: true,
      selected: false,
    });
    fireEvent.press(view.getByLabelText(handoverCheckOtp));
    expect(view.getByText(orderTrackingOtp)).toBeTruthy();

    fireEvent.press(view.getByLabelText(orderTrackingCallCustomer));
    fireEvent.press(view.getByLabelText(orderTrackingNavigate));
    expect(view.queryByLabelText('Message')).toBeNull();
    await act(async () => undefined);
    expect(openUrl).toHaveBeenCalledWith('tel:%2B919800011122');
    expect(openUrl).toHaveBeenCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=12.95,77.62',
    );
    fireEvent.press(view.getByLabelText(orderTrackingCustomerProblem));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));

    const otp = view.getByLabelText(orderTrackingOtp);
    fireEvent.changeText(otp, '0000');
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '0001');
    await act(async () => {
      releaseVerify();
    });
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '0002');
    await act(async () => {
      rejectVerify(new Error('late'));
    });
    const checked = verifyOtp.mock.calls.length;
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '482');
    expect(view.getByLabelText(orderTrackingOtp).props.value).toBe('482');
    expect(verifyOtp).toHaveBeenCalledTimes(checked);
    expect(view.queryByText(orderTrackingOtpWrong)).toBeNull();
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    expect(view.getByText(orderTrackingOtp)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '1111');
    await act(async () => undefined);
    expect(verifyOtp).toHaveBeenCalledWith('token', orderId, '1111');
    expect(view.getByText(orderTrackingOtpWrong)).toBeTruthy();
    expect(view.queryByText(orderTrackingReceiver)).toBeNull();
    expect(view.queryByText(orderTrackingPaid('₹486'))).toBeNull();
    expect(view.getByText('0 of 4 done')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '2222');
    await act(async () => undefined);
    expect(view.getByText('Delivery OTP is locked')).toBeTruthy();
    expect(view.getByText(orderTrackingOtpWrong)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '3333');
    await act(async () => undefined);
    expect(view.getByText('Offline')).toBeTruthy();
    expect(view.queryByText(orderTrackingOtpWrong)).toBeNull();
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '4821');
    await act(async () => undefined);
    expect(verifyOtp).toHaveBeenCalledWith('token', orderId, '4821');
    expect(view.getByText('1 of 4 done')).toBeTruthy();
    expect(view.queryByText(orderTrackingOtp)).toBeNull();
    expect(view.getByText(orderTrackingPaid('₹486'))).toBeTruthy();
    expect(view.getByText(orderTrackingPaidHint)).toBeTruthy();
    expect(view.getByText(orderTrackingReceiverHint('Lakshmi R.', true))).toBeTruthy();
    expect(view.getByRole('tab', { name: 'Lakshmi' }).props.accessibilityState).toEqual({
      selected: false,
    });

    expect(view.queryByLabelText(orderTrackingReceiverName)).toBeNull();
    fireEvent.press(view.getByRole('tab', { name: orderTrackingReceiverFamily }));
    expect(view.getByText('1 of 4 done')).toBeTruthy();
    expect(view.getByLabelText(orderTrackingReceiverName)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingReceiverName), '   ');
    expect(view.getByText('1 of 4 done')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingReceiverName), ` ${'A'.repeat(90)} `);
    expect(view.getByLabelText(orderTrackingReceiverName).props.value).toHaveLength(80);
    fireEvent.changeText(view.getByLabelText(orderTrackingReceiverName), ' Ravi  Kumar ');
    expect(view.getByText('2 of 4 done')).toBeTruthy();
    expect(view.getByText(orderTrackingReceiver)).toBeTruthy();
    expect(view.queryByText(orderTrackingPhotoId)).toBeNull();
    fireEvent.press(view.getByLabelText(handoverCheckPhotoId));
    expect(view.getByText(orderTrackingIdMatch('Ravi Kumar'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(handoverCheckReceiver));
    expect(
      view.getByRole('tab', { name: orderTrackingReceiverFamily }).props.accessibilityState,
    ).toEqual({
      selected: true,
    });
    fireEvent.press(view.getByRole('tab', { name: 'Lakshmi' }));
    expect(view.queryByLabelText(orderTrackingReceiverName)).toBeNull();
    expect(view.getByText(orderTrackingPhotoId)).toBeTruthy();
    expect(
      view.getByRole('tab', { name: orderTrackingIdAadhaar }).props.accessibilityState,
    ).toEqual({
      selected: true,
    });
    fireEvent.press(view.getByRole('tab', { name: orderTrackingIdLicence }));
    fireEvent.press(view.getByRole('tab', { name: orderTrackingIdVoter }));
    fireEvent.press(view.getByRole('tab', { name: orderTrackingIdAadhaar }));
    expect(
      view.getByRole('tab', { name: orderTrackingIdAadhaar }).props.accessibilityState,
    ).toEqual({
      selected: true,
    });
    fireEvent.changeText(view.getByLabelText(orderTrackingIdDigits), '12ab');
    expect(view.getByLabelText(orderTrackingIdDigits).props.value).toBe('12');
    fireEvent.press(view.getByRole('checkbox', { name: orderTrackingIdMatch('Lakshmi R.') }));
    expect(view.getByText(orderTrackingPhotoId)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingIdDigits), '1234');
    expect(view.getByText('3 of 4 done')).toBeTruthy();
    expect(view.getByText(orderTrackingHandoverPhoto)).toBeTruthy();

    fireEvent.press(view.getByLabelText(handoverCheckPhotoId));
    expect(
      view.getByRole('checkbox', { name: orderTrackingIdMatch('Lakshmi R.') }).props
        .accessibilityState,
    ).toEqual({
      checked: true,
    });
    fireEvent.press(view.getByRole('checkbox', { name: orderTrackingIdMatch('Lakshmi R.') }));
    expect(view.getByText('2 of 4 done')).toBeTruthy();
    expect(view.getByText(orderTrackingPhotoId)).toBeTruthy();
    fireEvent.press(view.getByRole('checkbox', { name: orderTrackingIdMatch('Lakshmi R.') }));
    expect(view.getByText(orderTrackingPhotoId)).toBeTruthy();
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    expect(view.getByText(orderTrackingHandoverPhoto)).toBeTruthy();

    fireEvent.press(view.getByLabelText(orderTrackingTake));
    await act(async () => undefined);
    expect(view.getByText(orderTrackingHandoverPhoto)).toBeTruthy();
    expect(view.queryByText(orderTrackingCameraDenied)).toBeNull();
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    fireEvent.press(view.getByLabelText(orderTrackingTake));
    expect(await view.findByText(orderTrackingCameraDenied)).toBeTruthy();
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://hand.jpg', base64: 'AQID' }],
    } as never);
    fireEvent.press(view.getByLabelText(orderTrackingTake));
    expect(await view.findByText('4 of 4 done')).toBeTruthy();
    expect(view.queryByText(orderTrackingCameraDenied)).toBeNull();
    expect(view.queryByText(orderTrackingHandoverPhoto)).toBeNull();
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    expect(view.getByText(orderTrackingHandoverPhoto)).toBeTruthy();
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    expect(view.queryByText(orderTrackingHandoverPhoto)).toBeNull();

    fireEvent.press(view.getByLabelText(handoverCheckOtp));
    expect(view.getByText(orderTrackingOtp)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingOtpMissing));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    fireEvent.press(view.getByLabelText(handoverCheckOtp));
    expect(view.queryByText(orderTrackingOtp)).toBeNull();
    expect(view.getByText('4 of 4 done')).toBeTruthy();

    const delivered = view.getByLabelText(orderTrackingDelivered);
    expect(delivered.props.accessibilityState).toEqual({ disabled: false });
    slide(delivered, 0.2);
    expect(deliver).not.toHaveBeenCalled();
    await act(async () => {
      slide(view.getByLabelText(orderTrackingDelivered), 1);
    });
    expect(deliver).toHaveBeenCalledWith('token', orderId, '4821', {
      receiver: 'customer',
      receiverName: null,
    });
    expect(view.getByText(orderTrackingOtpWrong)).toBeTruthy();
    expect(view.getByText('3 of 4 done')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '1111');
    await act(async () => undefined);
    expect(view.queryByText(orderTrackingOtpWrong)).toBeNull();
    expect(view.getByText('4 of 4 done')).toBeTruthy();
    await act(async () => {
      slide(view.getByLabelText(orderTrackingDelivered), 1);
    });
    expect(view.getByText('Delivery OTP is locked')).toBeTruthy();
    expect(view.getByText(orderTrackingOtpWrong)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '0042');
    await act(async () => undefined);
    await act(async () => {
      slide(view.getByLabelText(orderTrackingDelivered), 1);
    });
    expect(view.getByText('Offline')).toBeTruthy();
    expect(view.queryByText(orderTrackingOtpWrong)).toBeNull();

    await act(async () => {
      slide(view.getByLabelText(orderTrackingDelivered), 1);
    });
    expect(deliver).toHaveBeenLastCalledWith('token', orderId, '0042', {
      receiver: 'customer',
      receiverName: null,
    });
    expect(await view.findByLabelText('Open tracking')).toBeTruthy();
  });

  it('collects cash and skips photo ID when the order is not a prescription', async () => {
    const plain: PharmacyTrip = {
      ...trip,
      status: 'RIDER_ON_THE_WAY',
      requiresPrescription: false,
      paymentMethod: 'COD',
      drop: { ...emptyDrop, name: '   ' },
    };
    const view = renderTrip(
      orders(
        async () => plain,
        undefined,
        undefined,
        async () => ({ ...plain, status: 'RIDER_ARRIVED_CUSTOMER' }),
      ),
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    const arrived = await view.findByLabelText(orderTrackingArrivedCustomer);
    await act(async () => {
      slide(arrived, 1);
    });
    expect(view.queryByText('COLLECT ₹486')).toBeNull();
    expect(view.queryByText(orderTrackingPaidChip)).toBeNull();
    expect(view.queryByText(orderTrackingPaidHint)).toBeNull();
    expect(view.queryByText(orderTrackingCustomerNote)).toBeNull();
    expect(view.queryByLabelText(handoverCheckPhotoId)).toBeNull();
    expect(view.getByText('0 of 4 done')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '4821');
    await act(async () => undefined);
    expect(view.getByText('COLLECT ₹486')).toBeTruthy();
    expect(view.queryByText('Payment successful')).toBeNull();
    expect(view.getByText('1 of 4 done')).toBeTruthy();
    expect(view.getByText(orderTrackingReceiverHint(orderTrackingCustomer, false))).toBeTruthy();
    expect(view.getAllByText(orderTrackingCustomer).length).toBeGreaterThan(0);
    fireEvent.press(view.getByRole('tab', { name: orderTrackingReceiverFamily }));
    expect(view.getByText('1 of 4 done')).toBeTruthy();
    expect(view.getByLabelText(orderTrackingReceiverName)).toBeTruthy();
    expect(view.queryByText(orderTrackingHandoverPhoto)).toBeNull();
    fireEvent.changeText(view.getByLabelText(orderTrackingReceiverName), 'Meera Nair');
    expect(view.getByText('2 of 4 done')).toBeTruthy();
    expect(view.queryByText(orderTrackingHandoverPhoto)).toBeNull();
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    expect(view.getByText(orderTrackingHandoverPhoto)).toBeTruthy();
    expect(view.queryByText(orderTrackingPhotoId)).toBeNull();
    fireEvent.press(view.getByLabelText(handoverCheckOtp));
    expect(view.getByText(orderTrackingOtp)).toBeTruthy();
    fireEvent.press(view.getByLabelText(handoverCheckReceiver));
    expect(view.queryByText(orderTrackingOtp)).toBeNull();
    expect(view.getByText(orderTrackingReceiver)).toBeTruthy();
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://hand.jpg', base64: 'AQID' }],
    } as never);
    fireEvent.press(view.getByLabelText(handoverCheckPhoto));
    fireEvent.press(view.getByLabelText(orderTrackingTake));
    expect(await view.findByText('Payment successful')).toBeTruthy();
    expect(view.getByText('4 of 4 done')).toBeTruthy();
    expect(view.queryByText('COLLECT ₹486')).toBeNull();
  });
});
