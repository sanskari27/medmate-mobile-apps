import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Image, Pressable, Text } from 'react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import { renderWithStore, signedInState } from '../../../../../test/render';
import { sessionFixture } from '../../../../../test/session-fixture';
import { initialAddressState } from '../../../address/store/address.slice';
import { initialHomeState } from '../../store/home.slice';
import type { RootState } from '../../../../store/root.reducer';
import type { NearbyPharmacy } from '../../types/home';
import {
  allHoursTag,
  allHoursTitle,
  arrivalLabel,
  pharmaciesLoading,
  tryAgain,
  clockLabel,
  closedLabel,
  closesSoonLabel,
  deliveringCount,
  deliveryFeeLabel,
  distanceLabel,
  howDeliveryFee,
  howDeliveryTitle,
  hoursLabel,
  licenceLine,
  namedPlace,
  nearestToYou,
  openAllNight,
  openStoreLabel,
  visitStore,
  noDeliveryFee,
  openNowLabel,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesEmptyNote,
  pharmaciesNone,
  pharmaciesNoneNote,
  pharmacyFallback,
  pharmacySearchLabel,
  storesDelivering,
  under20Label,
  within1Label,
} from '../../utils/copy';
import {
  fastestOpenMinutes,
  matchesFilters,
  matchesQuery,
  nearestAllHoursPharmacy,
  nearestFreePharmacy,
  nearbyHoursKnown,
  onlinePharmacies,
  openFilters,
  openStoreCount,
  storeHoursTag,
} from '../../utils/pharmacies';
import { PharmaciesScreen } from './PharmaciesScreen';

const evening = new Date('2026-11-28T20:40:00+05:30');
const midnight = new Date('2026-11-28T00:00:00+05:30');

const Stack = createNativeStackNavigator();

function pharmacy(overrides: Partial<NearbyPharmacy> = {}): NearbyPharmacy {
  return {
    pharmacyId: 'pharmacy-1',
    name: 'Apollo',
    address: '12 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    latitude: 12.97,
    longitude: 77.59,
    distanceKm: 0.5,
    acceptOnlineOrders: true,
    licenceNumber: 'KA-1',
    pharmacistName: 'Asha Rao',
    openingHours: [],
    closed: false,
    closesOn: '21:00',
    deliveryCharge: { amount: '0.00', distanceKm: 0.5 },
    image: { url: 'https://cdn.example/apollo.png' },
    banner: { url: 'https://cdn.example/apollo-banner.png' },
    openAllHours: false,
    opensAt: null,
    ...overrides,
  };
}

const near = pharmacy();
const paid = pharmacy({
  pharmacyId: 'pharmacy-2',
  name: 'Sri Sai',
  address: '',
  city: 'Jayanagar',
  distanceKm: 3.2,
  licenceNumber: null,
  pharmacistName: ' ',
  closesOn: '13:30',
  image: null,
  deliveryCharge: { amount: '20.00', distanceKm: 3.2 },
});
const night = pharmacy({
  pharmacyId: 'pharmacy-6',
  name: 'Night Care',
  address: '4th Block',
  city: 'Indiranagar',
  distanceKm: 2,
  image: null,
  banner: null,
  licenceNumber: null,
  pharmacistName: null,
  openAllHours: true,
  opensAt: null,
  closesOn: '23:59',
  deliveryCharge: { amount: '20.00', distanceKm: 2 },
});
const shut = pharmacy({
  pharmacyId: 'pharmacy-3',
  name: '   ',
  address: '1 Market',
  distanceKm: 2,
  closed: true,
  closesOn: null,
  licenceNumber: ' ',
  pharmacistName: 'Meena Rao',
});
const blank = pharmacy({
  pharmacyId: 'pharmacy-4',
  name: null,
  address: null,
  city: null,
  distanceKm: 4,
  licenceNumber: null,
  pharmacistName: null,
  banner: null,
  deliveryCharge: { amount: '20.50', distanceKm: 4 },
});
const offline = pharmacy({ pharmacyId: 'pharmacy-5', acceptOnlineOrders: false, name: 'Hidden' });

function ready(items: NearbyPharmacy[], email: string | null = null, selected = true): RootState {
  const state = signedInState();
  const session = sessionFixture();
  session.account.email = email;
  state.auth.session = session;
  return {
    ...state,
    address: {
      ...initialAddressState,
      status: 'ready',
      items: selected ? [addressFixture({ selected: true, label: 'home' })] : [],
    },
    home: { ...initialHomeState, status: 'ready', pharmacies: items },
  };
}

function Open({ navigation }: { navigation: { navigate(name: string): void } }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open list"
      onPress={() => navigation.navigate('Pharmacies')}
    >
      <Text>Open list</Text>
    </Pressable>
  );
}

function Shown({
  route,
  navigation,
}: {
  route: { params?: { pharmacyId?: string } };
  navigation: { goBack(): void };
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to list"
      onPress={() => navigation.goBack()}
    >
      <Text>{route.params?.pharmacyId}</Text>
    </Pressable>
  );
}

function renderList(state: RootState, clock?: Date) {
  function Screen() {
    return <PharmaciesScreen clock={clock} />;
  }
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Open" component={Open} />
        <Stack.Screen
          name="Pharmacies"
          component={clock === undefined ? PharmaciesScreen : Screen}
        />
        <Stack.Screen name="Pharmacy" component={Shown} />
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: state },
  );
}

describe('pharmacy list copy', () => {
  it('formats the fee, the close time, and the licence line', () => {
    expect(deliveryFeeLabel('0.00')).toBe(noDeliveryFee);
    expect(deliveryFeeLabel('20.00')).toBe('₹20 delivery');
    expect(deliveryFeeLabel('20.50')).toBe('₹20.50 delivery');
    expect(clockLabel('21:00')).toBe('9 pm');
    expect(clockLabel('09:00')).toBe('9 am');
    expect(clockLabel('00:00')).toBe('12 am');
    expect(clockLabel('12:00')).toBe('12 pm');
    expect(clockLabel('13:30')).toBe('1:30 pm');
    expect(clockLabel('09:05')).toBe('9:05 am');
    expect(hoursLabel(true, '21:00')).toBe(closedLabel);
    expect(hoursLabel(false, null)).toBe(closedLabel);
    expect(hoursLabel(false, '21:00')).toBe('Open till 9 pm');
    expect(licenceLine(null, null)).toBeNull();
    expect(licenceLine('  ', '  ')).toBeNull();
    expect(licenceLine('KA-1', null)).toBe('Lic. KA-1');
    expect(licenceLine(null, 'Asha Rao')).toBe('Pharmacist Asha Rao');
    expect(licenceLine('KA-1', 'Asha Rao')).toBe('Lic. KA-1 · Pharmacist Asha Rao');
    expect(storesDelivering(0, null)).toBe('0 licensed stores delivering now');
    expect(storesDelivering(2, 15)).toBe('2 licensed stores delivering now · fastest in 15 min');
  });

  it('keeps online stores nearest first and applies each filter', () => {
    expect(onlinePharmacies([paid, offline, near]).map((item) => item.pharmacyId)).toEqual([
      near.pharmacyId,
      paid.pharmacyId,
    ]);
    expect(matchesQuery(near, '  ')).toBe(true);
    expect(matchesQuery(near, 'apollo')).toBe(true);
    expect(matchesQuery(near, 'missing')).toBe(false);
    expect(matchesFilters(shut, openFilters)).toBe(false);
    expect(matchesFilters(paid, { ...openFilters, under20: true })).toBe(false);
    expect(matchesFilters(near, { ...openFilters, under20: true })).toBe(true);
    expect(matchesFilters(paid, { ...openFilters, within1Km: true })).toBe(false);
    expect(matchesFilters(near, { ...openFilters, within1Km: true })).toBe(true);
    expect(matchesFilters(paid, { ...openFilters, freeDelivery: true })).toBe(false);
    expect(matchesFilters(near, { ...openFilters, freeDelivery: true })).toBe(true);
    expect(
      matchesFilters(shut, {
        openNow: false,
        under20: false,
        within1Km: false,
        freeDelivery: false,
      }),
    ).toBe(true);
    expect(openStoreCount([near, shut])).toBe(1);
    expect(fastestOpenMinutes([shut])).toBeNull();
    expect(fastestOpenMinutes([paid, near])).toBe(30);
    expect(nearestFreePharmacy([])).toBeNull();
    expect(nearestFreePharmacy([paid, near])?.pharmacyId).toBe(near.pharmacyId);
    expect(nearestFreePharmacy([{ ...near, deliveryCharge: null }])).toBeNull();
    expect(
      matchesFilters({ ...near, deliveryCharge: null }, { ...openFilters, freeDelivery: true }),
    ).toBe(false);
    expect(nearestAllHoursPharmacy([near])).toBeNull();
    expect(nearestAllHoursPharmacy([paid, night])?.pharmacyId).toBe(night.pharmacyId);
    expect(nearbyHoursKnown(near)).toBe(true);
    expect(nearbyHoursKnown({ ...near, closesOn: null, openingHours: [], closed: false })).toBe(
      false,
    );
    expect(namedPlace('Night Care', '')).toBe('Night Care');
    expect(namedPlace('Night Care', 'Indiranagar')).toBe('Night Care · Indiranagar');
    expect(storeHoursTag(true, '21:00', evening)).toBe('closed');
    expect(storeHoursTag(false, null, evening)).toBeNull();
    expect(storeHoursTag(false, '9pm', evening)).toBeNull();
    expect(storeHoursTag(false, '24:00', evening)).toBeNull();
    expect(storeHoursTag(false, '12:60', evening)).toBeNull();
    expect(storeHoursTag(false, '21:00', evening)).toBe('soon');
    expect(storeHoursTag(false, '21:10', evening)).toBe('soon');
    expect(storeHoursTag(false, '20:40', evening)).toBe('soon');
    expect(storeHoursTag(false, '21:11', evening)).toBeNull();
    expect(storeHoursTag(false, '13:30', evening)).toBeNull();
    expect(storeHoursTag(false, '00:20', midnight)).toBe('soon');
    expect(storeHoursTag(false, '00:31', midnight)).toBeNull();
  });
});

describe('PharmaciesScreen', () => {
  it('lists open stores and filters them', () => {
    const view = renderList(
      ready([paid, shut, blank, offline, near, night], 'ada@medmate.in'),
      evening,
    );
    fireEvent.press(view.getByLabelText('Open list'));

    expect(view.getByRole('header')).toBeTruthy();
    expect(view.getByText(pharmaciesAccent)).toBeTruthy();
    expect(view.getByText(storesDelivering(4, 15))).toBeTruthy();
    expect(view.getByText(nearestToYou)).toBeTruthy();
    expect(view.getByText(openAllNight)).toBeTruthy();
    expect(view.getByText(allHoursTitle)).toBeTruthy();
    expect(view.getAllByText(visitStore)[0]).toBeTruthy();
    expect(view.getByText(namedPlace('Night Care', '4th Block'))).toBeTruthy();
    expect(view.getByText(allHoursTag)).toBeTruthy();
    expect(view.UNSAFE_getAllByType(Image).length).toBeGreaterThan(0);
    expect(view.getAllByText('NC').length).toBeGreaterThan(0);
    expect(view.getAllByText(closesSoonLabel).length).toBeGreaterThan(0);
    expect(view.getByText(openNowLabel(4))).toBeTruthy();
    expect(view.getByLabelText('Apollo')).toBeTruthy();
    expect(view.getByText('12 MG Road · Open till 9 pm')).toBeTruthy();
    expect(view.getByText('Lic. KA-1 · Pharmacist Asha Rao')).toBeTruthy();
    expect(view.getAllByText(deliveryFeeLabel('0.00')).length).toBeGreaterThan(0);
    expect(view.getByText(arrivalLabel(0.5))).toBeTruthy();
    expect(view.getByText(distanceLabel(0.5))).toBeTruthy();
    expect(view.queryByLabelText('Morning Medicals')).toBeNull();
    expect(view.queryByLabelText('Hidden')).toBeNull();
    expect(view.getByText(howDeliveryTitle)).toBeTruthy();
    expect(view.getByText(howDeliveryFee)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(pharmacySearchLabel), 'jayanagar');
    expect(view.getByLabelText('Sri Sai')).toBeTruthy();
    expect(view.queryByLabelText('Apollo')).toBeNull();
    expect(view.getByText('Jayanagar · Open till 1:30 pm')).toBeTruthy();
    expect(view.getByText(deliveryFeeLabel('20.00'))).toBeTruthy();
    expect(view.queryByText('Lic. KA-1 · Pharmacist Asha Rao')).toBeNull();

    fireEvent.changeText(view.getByLabelText(pharmacySearchLabel), '');
    fireEvent.press(view.getByLabelText(openNowLabel(4)));
    expect(view.getByText('1 Market · Closed')).toBeTruthy();
    expect(view.getAllByText(closedLabel).length).toBeGreaterThan(0);
    expect(view.getByText('Pharmacist Meena Rao')).toBeTruthy();
    expect(view.getAllByLabelText(pharmacyFallback).length).toBeGreaterThan(0);
    expect(view.getByText(deliveryFeeLabel('20.50'))).toBeTruthy();
    expect(view.getAllByText('Open till 9 pm').length).toBeGreaterThan(0);

    fireEvent.press(view.getByLabelText(under20Label));
    fireEvent.press(view.getByLabelText(within1Label));
    fireEvent.press(view.getByLabelText(noDeliveryFee));
    expect(view.getByLabelText('Apollo')).toBeTruthy();
    expect(view.queryByLabelText('Sri Sai')).toBeNull();
    expect(view.getByText(deliveringCount(1))).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(pharmacySearchLabel), 'nowhere');
    expect(view.getByText(pharmaciesNone)).toBeTruthy();
    expect(view.getByText(pharmaciesNoneNote)).toBeTruthy();
  });

  it('lists closed stores with their opening time when none is open', () => {
    const view = renderList(ready([{ ...shut, opensAt: '2099-01-05T09:00:00+05:30' }]));
    fireEvent.press(view.getByLabelText('Open list'));
    expect(view.getByText('1 Market · Closed · Opens Monday at 9 am')).toBeTruthy();
    expect(view.queryByText(pharmaciesNone)).toBeNull();
  });

  it('shows one highlight when only one kind of store matches', () => {
    const freeOnly = renderList(
      ready([pharmacy({ pharmacyId: 'free-blank', name: null, image: null })]),
    );
    fireEvent.press(freeOnly.getByLabelText('Open list'));
    expect(freeOnly.getByText(nearestToYou)).toBeTruthy();
    expect(freeOnly.queryByText(allHoursTitle)).toBeNull();

    const hoursOnly = renderList(
      ready([
        {
          ...night,
          address: '',
          city: 'Indiranagar',
          banner: { url: 'https://cdn.example/hours.png' },
        },
      ]),
    );
    fireEvent.press(hoursOnly.getByLabelText('Open list'));
    expect(hoursOnly.getByText(namedPlace('Night Care', 'Indiranagar'))).toBeTruthy();
    expect(hoursOnly.queryByText(nearestToYou)).toBeNull();

    const unnamedHours = renderList(
      ready([
        {
          ...night,
          name: null,
          address: null,
          city: null,
          image: { url: 'https://cdn.example/night.png' },
        },
      ]),
    );
    fireEvent.press(unnamedHours.getByLabelText('Open list'));
    expect(unnamedHours.getAllByText(pharmacyFallback).length).toBeGreaterThan(0);
  });

  it('hides hours and the fee when nearby omitted them', () => {
    const view = renderList(
      ready([
        pharmacy({
          closesOn: null,
          openingHours: [],
          closed: false,
          deliveryCharge: null,
          licenceNumber: null,
          pharmacistName: null,
        }),
      ]),
    );
    fireEvent.press(view.getByLabelText('Open list'));
    expect(view.getByLabelText('Apollo')).toBeTruthy();
    expect(view.queryByText('12 MG Road · Closed')).toBeNull();
    expect(view.getAllByText(noDeliveryFee)).toHaveLength(1);
    expect(view.getByText('12 MG Road')).toBeTruthy();
    const bare = renderList(
      ready([
        pharmacy({
          address: null,
          city: null,
          closesOn: null,
          openingHours: [],
          closed: false,
          deliveryCharge: null,
          openAllHours: true,
        }),
      ]),
    );
    fireEvent.press(bare.getByLabelText('Open list'));
    expect(bare.getByLabelText('Apollo')).toBeTruthy();
    expect(bare.queryByText('12 MG Road')).toBeNull();
    expect(bare.getByText(allHoursTag)).toBeTruthy();
  });

  it('opens a store from a card and from either highlight', () => {
    const view = renderList(ready([paid, near, night]), evening);
    fireEvent.press(view.getByLabelText('Open list'));
    fireEvent.press(view.getByLabelText(openStoreLabel(nearestToYou, 'Apollo')));
    expect(view.getByText('pharmacy-1')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to list'));
    fireEvent.press(view.getByLabelText(openStoreLabel(openAllNight, 'Night Care')));
    expect(view.getByText('pharmacy-6')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to list'));
    fireEvent.press(view.getByLabelText('Sri Sai'));
    expect(view.getByText('pharmacy-2')).toBeTruthy();
  });

  it('shows an empty list when nothing is nearby', () => {
    const view = renderList(ready([], null, false));
    fireEvent.press(view.getByLabelText('Open list'));
    expect(view.getByText(storesDelivering(0, null))).toBeTruthy();
    expect(view.getByText(pharmaciesEmpty)).toBeTruthy();
    expect(view.getByText(pharmaciesEmptyNote)).toBeTruthy();
  });

  it('waits for the stores and retries a failed load', async () => {
    const state = ready([]);
    const loading = renderList({ ...state, home: { ...state.home, status: 'loading' } });
    fireEvent.press(loading.getByLabelText('Open list'));
    expect(loading.getByLabelText(pharmaciesLoading)).toBeTruthy();
    expect(loading.queryByText(pharmaciesEmpty)).toBeNull();
    loading.unmount();

    const failed = renderList({
      ...state,
      home: { ...state.home, status: 'failed', error: 'offline' },
    });
    fireEvent.press(failed.getByLabelText('Open list'));
    expect(failed.getByText('offline')).toBeTruthy();
    fireEvent.press(failed.getByLabelText(tryAgain));
    expect(await failed.findByText(pharmaciesEmpty)).toBeTruthy();
  });
});
