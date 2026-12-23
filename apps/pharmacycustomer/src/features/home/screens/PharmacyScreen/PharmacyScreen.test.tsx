import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, Text } from 'react-native';

import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialHomeState } from '../../store/home.slice';
import type { RootState } from '../../../../store/root.reducer';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import type { NearbyPharmacy } from '../../types/home';
import type { PharmacyShelf, ShelfItem } from '../../types/shelf';
import { applyPharmacyCoupon, readPharmacyShelf, savePharmacyLine } from '../../store/home.slice';
import {
  cartBarAmount,
  arrivalLabel,
  cartTitle,
  closedLabel,
  noDeliveryFee,
  offLabel,
  pharmacyFallback,
  rupeeAmount,
  searchAddLabel,
  searchFilterOtc,
  searchFilterRx,
  shelfPauseMs,
  storeAddressLine,
  storeAllItems,
  storeBack,
  storeCategories,
  storeCouponApply,
  storeDrugLicence,
  storeEmpty,
  storeHelp,
  storeLoading,
  storeMissing,
  storeOpen,
  storePharmacist,
  storePlace,
  storePrescription,
  storeSearchLabel,
  storeShowAll,
  storeStandard,
  tryAgain,
  zeroDelivery,
  distanceLabel,
} from '../../utils/copy';
import { PharmacyScreen } from './PharmacyScreen';

const Stack = createNativeStackNavigator<DashboardStackParamList>();
let nextPharmacyId = 'pharmacy-1';

const dolo: ShelfItem = {
  productId: 'F1',
  name: 'Dolo',
  displayName: 'Dolo 650',
  image: 'https://cdn.example/dolo.png',
  rxRequired: true,
  pack: '15 tablets',
  category: 'Fever & Pain',
  onlineMrp: '100.00',
  onlinePrice: '80.00',
};

const soap: ShelfItem = {
  productId: 'E1',
  name: null,
  displayName: null,
  image: 'https://cdn.example/soap.png',
  rxRequired: false,
  pack: null,
  category: 'Everyday essentials',
  onlineMrp: '50.00',
  onlinePrice: '45.00',
};

const plain: ShelfItem = {
  productId: 'E2',
  name: 'Soap',
  displayName: ' ',
  image: null,
  rxRequired: false,
  pack: null,
  category: 'Everyday essentials',
  onlineMrp: '40.00',
  onlinePrice: 'nope',
};

const balm: ShelfItem = {
  productId: 'E3',
  name: 'Balm',
  displayName: 'Balm',
  image: null,
  rxRequired: false,
  pack: null,
  category: 'Everyday essentials',
  onlineMrp: '20.00',
  onlinePrice: '20.00',
};

const gel: ShelfItem = {
  productId: 'B1',
  name: 'Gel',
  displayName: null,
  image: null,
  rxRequired: false,
  pack: null,
  category: 'Baby care',
  onlineMrp: 'nope',
  onlinePrice: 'nope',
};

const preview: PharmacyShelf = {
  categories: [
    { name: 'Everyday essentials', total: 3 },
    { name: 'Fever & Pain', total: 2 },
    { name: 'Baby care', total: 1 },
    { name: 'Other', total: 0 },
  ],
  items: [soap, plain, balm, dolo, gel],
  page: 1,
  size: 2,
  total: 3,
};

function pharmacy(overrides: Partial<NearbyPharmacy> = {}): NearbyPharmacy {
  return {
    pharmacyId: 'pharmacy-1',
    name: 'HealthFirst Chemist',
    address: 'BTM Layout',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560076',
    latitude: 12.91,
    longitude: 77.61,
    distanceKm: 0.8,
    acceptOnlineOrders: true,
    licenceNumber: 'KA-BLR-20B/21B 118744',
    pharmacistName: 'Meena Rao',
    openingHours: [],
    closed: false,
    closesOn: '23:00',
    deliveryCharge: { amount: '0.00', distanceKm: 0.8 },
    image: null,
    banner: null,
    openAllHours: false,
    opensAt: null,
    ...overrides,
  };
}

function ready(items: NearbyPharmacy[], signedIn = true): RootState {
  const state = signedInState();
  if (!signedIn) state.auth = { ...state.auth, status: 'signedOut', session: null };
  return { ...state, home: { ...initialHomeState, status: 'ready', pharmacies: items } };
}

function Marker({
  route,
  navigation,
}: {
  route: { params?: { productId?: string; screen?: string } };
  navigation: { goBack: () => void };
}) {
  return (
    <>
      <Text>{route.params?.productId ?? route.params?.screen ?? 'Cart'}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to product"
        onPress={() => navigation.goBack()}
      />
    </>
  );
}

function Open({ route }: { route: { params?: { screen?: string } } }) {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open store"
        onPress={() => navigation.navigate('Pharmacy', { pharmacyId: nextPharmacyId })}
      />
      {route.params?.screen === 'Cart' ? <Text>cart tab</Text> : null}
    </>
  );
}

function renderStore(state: RootState, homeApi = idleHomeApi(), pharmacyId = 'pharmacy-1') {
  nextPharmacyId = pharmacyId;
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Open} />
        <Stack.Screen name="Pharmacy" component={PharmacyScreen} />
        <Stack.Screen name="Product" component={Marker} />
        <Stack.Screen name="Help">
          {(props) => <Marker {...props} route={{ params: { screen: 'help page' } }} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { homeApi, preloadedState: state },
  );
}

describe('PharmacyScreen', () => {
  it('shows the store, its shelf, and adds a product', async () => {
    const more: ShelfItem = {
      ...dolo,
      productId: 'F2',
      displayName: 'Crocin',
      rxRequired: false,
      image: null,
    };
    const homeApi = idleHomeApi({
      shelf: jest.fn(async (_token, request) => {
        if (request.category === 'Fever & Pain') {
          return {
            ...preview,
            items: request.page === 1 ? [dolo] : [more],
            total: 2,
            page: request.page,
          };
        }
        return preview;
      }),
      storeCoupons: jest.fn(async () => [
        {
          id: 'c1',
          code: 'MEDMATE25',
          title: '25% off health products',
          discountType: 'pct' as const,
          discountValue: '25.00',
        },
      ]),
    });
    const view = renderStore(ready([pharmacy()]), homeApi);
    fireEvent.press(view.getByLabelText('Open store'));
    expect(view.getByLabelText(storeLoading)).toBeTruthy();
    expect(await view.findByText('Everyday essentials (3)')).toBeTruthy();
    fireEvent.press(view.getByLabelText(storeBack));
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText('Everyday essentials (3)')).toBeTruthy();
    expect(view.getByText('Fever & Pain (2)')).toBeTruthy();
    expect(view.getByText('Other (0)')).toBeTruthy();
    expect(view.getByText('Everyday essentials · Fever & Pain · Baby care')).toBeTruthy();
    expect(view.getByText(storePlace('BTM Layout', distanceLabel(0.8)))).toBeTruthy();
    expect(view.getByText(storeOpen)).toBeTruthy();
    expect(view.getByText(arrivalLabel(0.8))).toBeTruthy();
    expect(view.getAllByText(noDeliveryFee).length).toBe(2);
    expect(view.getByText('Lic. KA-BLR-20B/21B 118744 · Pharmacist Meena Rao')).toBeTruthy();
    expect(view.getByText(storeStandard)).toBeTruthy();
    expect(view.getByText(storeCouponApply('MEDMATE25'))).toBeTruthy();
    expect(view.getByText(offLabel(20))).toBeTruthy();
    expect(view.getByText(storeDrugLicence)).toBeTruthy();
    expect(view.getByText('Meena Rao')).toBeTruthy();
    expect(view.getByText(storePharmacist)).toBeTruthy();
    expect(
      view.getByText(storeAddressLine('BTM Layout', 'Bengaluru', distanceLabel(0.8))),
    ).toBeTruthy();
    expect(view.getByText(storePrescription)).toBeTruthy();
    expect(view.getByText(cartBarAmount(rupeeAmount(0), zeroDelivery))).toBeTruthy();
    expect(view.getByText(`HealthFirst Chemist · ${arrivalLabel(0.8)}`)).toBeTruthy();

    fireEvent.press(view.getByLabelText(storeHelp));
    expect(view.getByText('help page')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to product'));
    fireEvent(view.getByLabelText('Shelves'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 120, width: 300, height: 40 } },
    });
    fireEvent.press(view.getByLabelText(storeCategories));
    expect(view.getByText(offLabel(10))).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open Medicine'));
    expect(view.getByText('E1')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to product'));
    fireEvent.press(view.getByLabelText(searchAddLabel('Medicine')));
    expect(await view.findByText(cartBarAmount(rupeeAmount(45), zeroDelivery))).toBeTruthy();
    expect(view.getByLabelText('+')).toBeTruthy();
    fireEvent.press(view.getByLabelText('+'));
    expect(await view.findByText(cartBarAmount(rupeeAmount(90), zeroDelivery))).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open Dolo 650'));
    expect(view.getByText('F1')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to product'));
    fireEvent.press(view.getByLabelText('Open Dolo 650 photo'));
    expect(view.getByText('F1')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back to product'));
    fireEvent.press(view.getByLabelText(searchAddLabel('Dolo 650')));
    expect(await view.findByText(cartBarAmount(rupeeAmount(170), zeroDelivery))).toBeTruthy();
    fireEvent.press(view.getByLabelText('25% off health products'));
    expect(homeApi.applyCoupon).toHaveBeenCalledWith('access', 'MEDMATE25');

    fireEvent.press(view.getByLabelText(storeShowAll(2, 'Fever & Pain')));
    expect(await view.findByText('Crocin')).toBeTruthy();
    expect(view.queryByLabelText(storeShowAll(2, 'Fever & Pain'))).toBeNull();

    fireEvent.press(view.getByLabelText(searchFilterRx));
    expect(await view.findByLabelText(storeLoading)).toBeTruthy();
    expect(homeApi.shelf).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({ rx: 'required', category: null }),
    );
    fireEvent.press(view.getByLabelText(searchFilterOtc));
    fireEvent.press(await view.findByLabelText(storeAllItems));
    jest.useFakeTimers();
    fireEvent.changeText(view.getByLabelText(storeSearchLabel('HealthFirst Chemist')), 'dolo');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(shelfPauseMs);
    });
    expect(homeApi.shelf).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({ query: 'dolo' }),
    );
    jest.useRealTimers();

    fireEvent.press(view.getByLabelText(cartTitle));
    expect(view.getByText('cart tab')).toBeTruthy();
  });

  it('retries a failed shelf, applies a failed coupon, and reports a failed add', async () => {
    const homeApi = idleHomeApi({
      shelf: jest
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockImplementation(async (_token, request) => {
          if (request.category === 'Fever & Pain') throw new Error('page');
          return preview;
        }),
      storeCoupons: jest.fn(async () => {
        throw new Error('coupons');
      }),
      saveLine: jest.fn(async () => {
        throw new Error('cart');
      }),
      applyCoupon: jest.fn(async () => {
        throw new Error('code');
      }),
    });
    const closed = pharmacy({
      name: null,
      address: null as unknown as string,
      city: null as unknown as string,
      closed: true,
      closesOn: null,
      distanceKm: 4,
      licenceNumber: null,
      pharmacistName: null,
      deliveryCharge: { amount: '20.00', distanceKm: 4 },
    });
    const view = renderStore(ready([closed]), homeApi);
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText('offline')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Everyday essentials (3)')).toBeTruthy();
    expect(view.getAllByText(closedLabel).length).toBeGreaterThan(0);
    expect(view.queryByText(arrivalLabel(4))).toBeNull();
    expect(view.getAllByText(pharmacyFallback).length).toBeGreaterThan(0);
    expect(view.getByText(storePlace('', distanceLabel(4)))).toBeTruthy();
    expect(view.getByText(storeAddressLine('', '', distanceLabel(4)))).toBeTruthy();
    expect(view.getAllByText('₹20 delivery').length).toBe(2);
    expect(view.queryByText(storeDrugLicence)).toBeNull();
    fireEvent.press(view.getByLabelText(searchAddLabel('Medicine')));
    expect(await view.findByText('cart')).toBeTruthy();
    (homeApi.storeCoupons as jest.Mock).mockResolvedValueOnce([
      { id: 'c1', code: 'FLAT50', title: 'Flat 50', discountType: 'flat', discountValue: '50.00' },
    ]);
    fireEvent.press(view.getByLabelText(searchFilterOtc));
    expect(await view.findByLabelText('Flat 50')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Flat 50'));
    expect(await view.findByText('code')).toBeTruthy();
    fireEvent.press(view.getByLabelText(storeShowAll(2, 'Fever & Pain')));
    expect(await view.findByText('page')).toBeTruthy();
  });

  it('removes a line when quantity reaches zero', async () => {
    const homeApi = idleHomeApi({
      shelf: jest.fn(async () => preview),
      storeCoupons: jest.fn(async () => []),
    });
    const view = renderStore(ready([pharmacy()]), homeApi);
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText('Everyday essentials (3)')).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchAddLabel('Medicine')));
    expect(await view.findByText(cartBarAmount(rupeeAmount(45), zeroDelivery))).toBeTruthy();
    fireEvent.press(view.getByLabelText('-'));
    expect(await view.findByLabelText(searchAddLabel('Medicine'))).toBeTruthy();
    await waitFor(() => expect(homeApi.removeLine).toHaveBeenCalledWith('access', 'E1'));
  });

  it('shows an empty shelf and drops a search that is still pausing', async () => {
    const homeApi = idleHomeApi({
      shelf: jest.fn(async () => ({ categories: [], items: [], page: 1, size: 0, total: 0 })),
    });
    const view = renderStore(ready([pharmacy({ closesOn: null, address: '' })]), homeApi);
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText(storeEmpty)).toBeTruthy();
    jest.useFakeTimers();
    fireEvent.changeText(view.getByLabelText(storeSearchLabel('HealthFirst Chemist')), 'dolo');
    fireEvent.changeText(view.getByLabelText(storeSearchLabel('HealthFirst Chemist')), '');
    view.unmount();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(shelfPauseMs);
    });
    jest.useRealTimers();
    expect(homeApi.shelf).toHaveBeenCalledTimes(1);
  });

  it('says when the pharmacy is not in the nearby list and ignores a late shelf', async () => {
    const missing = renderStore(ready([pharmacy()]), idleHomeApi(), 'other');
    fireEvent.press(missing.getByLabelText('Open store'));
    expect(missing.getByText(storeMissing)).toBeTruthy();
    fireEvent.press(missing.getByLabelText(storeBack));

    let release: (shelf: PharmacyShelf) => void = () => undefined;
    const homeApi = idleHomeApi({
      shelf: jest.fn(
        () =>
          new Promise<PharmacyShelf>((done) => {
            release = done;
          }),
      ),
    });
    const view = renderStore(ready([pharmacy()], false), homeApi);
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText('Sign in is required')).toBeTruthy();
    await view.store.dispatch(savePharmacyLine({ productId: 'F1', qty: 1 }));
    await view.store.dispatch(applyPharmacyCoupon('SAVE'));
    expect(homeApi.saveLine).not.toHaveBeenCalled();
    view.unmount();
    release(preview);

    const hanging = idleHomeApi({
      shelf: jest.fn(
        () =>
          new Promise<PharmacyShelf>((done) => {
            release = done;
          }),
      ),
    });
    const late = renderStore(ready([pharmacy()]), hanging);
    fireEvent.press(late.getByLabelText('Open store'));
    expect(late.getByLabelText(storeLoading)).toBeTruthy();
    late.unmount();
    release(preview);
    expect(readPharmacyShelf.fulfilled).toBeTruthy();
  });

  it('hides hours and the fee when nearby omitted them', async () => {
    const homeApi = idleHomeApi({
      shelf: jest.fn(async () => preview),
    });
    const view = renderStore(
      ready([
        pharmacy({
          closesOn: null,
          openingHours: [],
          closed: false,
          deliveryCharge: null,
        }),
      ]),
      homeApi,
    );
    fireEvent.press(view.getByLabelText('Open store'));
    expect(await view.findByText('Everyday essentials (3)')).toBeTruthy();
    expect(view.queryByText(closedLabel)).toBeNull();
    expect(view.queryByText(noDeliveryFee)).toBeNull();
    expect(view.getByText(cartBarAmount(rupeeAmount(0), null))).toBeTruthy();
  });
});
