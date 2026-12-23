import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image, Pressable, Text } from 'react-native';

import {
  idleCareApi,
  idleHomeApi,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import type { CareApi } from '../../../care/api/care.api';
import type { CatalogHit } from '../../../care/types/care';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import type { HomeApi } from '../../api/home.api';
import {
  allFilterLabel,
  noResultsTitle,
  offLabel,
  rupeeAmount,
  searchAddLabel,
  searchBack,
  searchClear,
  searchFailed,
  searchFieldLabel,
  searchFilterCount,
  searchFilterDeal,
  searchFilterOtc,
  searchFilterRx,
  searchFooterUpload,
  searchIdleTitle,
  searchLoading,
  searchRequest,
  searchRxNote,
  searchSort,
  searchSortName,
  searchSortPriceAsc,
  searchUpload,
  showMoreLabel,
} from '../../utils/copy';
import { initialQuery, SearchScreen, searchPauseMs, searchPhase } from './SearchScreen';
import { cartBarItems, cartBarLabel } from '../../utils/copy';

async function pauseTyping() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(searchPauseMs);
  });
}

function hit(name: string, index: number, extra: Partial<CatalogHit> = {}): CatalogHit {
  return {
    productId: `CARE${index}`,
    name,
    price: index + 1,
    image: null,
    rxRequired: false,
    marketerName: null,
    pack: null,
    productForm: null,
    composition: null,
    onlineMrp: null,
    onlinePrice: null,
    ...extra,
  };
}

const Stack = createNativeStackNavigator();

function Origin() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="open search"
      onPress={() => navigation.navigate('Search', { query: 'Telma' })}
    />
  );
}

function ShownProduct({
  route,
  navigation,
}: {
  route: { params?: { productId?: string } };
  navigation: { goBack: () => void };
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="back from Product"
      onPress={() => navigation.goBack()}
    >
      <Text>{`opened ${route.params?.productId ?? ''}`}</Text>
    </Pressable>
  );
}

function Place({ route }: { route: { name: string } }) {
  const navigation = useNavigation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`back from ${route.name}`}
      onPress={() => navigation.goBack()}
    >
      <Text>{route.name}</Text>
    </Pressable>
  );
}

function renderSearch(careApi: CareApi, homeApi: HomeApi = idleHomeApi()) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Origin} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Cart">
          {({ navigation }) => <Text onPress={() => navigation.goBack()}>cart page</Text>}
        </Stack.Screen>
        <Stack.Screen name="Product" component={ShownProduct} />
        <Stack.Screen name="UploadPrescription" component={Place} />
        <Stack.Screen name="Prescriptions" component={Place} />
        <Stack.Screen name="MedicineRequests" component={Place} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, homeApi, preloadedState: signedInState() },
  );
}

describe('SearchScreen', () => {
  it('reads the opening query and names each result phase', () => {
    expect(initialQuery(undefined)).toBe('');
    expect(initialQuery({})).toBe('');
    expect(initialQuery({ query: undefined })).toBe('');
    expect(initialQuery({ query: '' })).toBe('');
    expect(initialQuery({ query: 'Telma' })).toBe('Telma');
    expect(searchPhase('T', 'ready', 1)).toBe('prompt');
    expect(searchPhase('Te', 'idle', 0)).toBe('loading');
    expect(searchPhase('Te', 'loading', 0)).toBe('loading');
    expect(searchPhase('Te', 'failed', 2)).toBe('failed');
    expect(searchPhase('Te', 'ready', 0)).toBe('empty');
    expect(searchPhase('Te', 'ready', 1)).toBe('ready');
    expect(showMoreLabel(51, 5)).toBe('Show 20 more of 51');
    expect(showMoreLabel(6, 5)).toBe('Show 1 more of 6');
    expect(showMoreLabel(1, 5)).toBe('Show 0 more of 1');
  });

  it('fills the field from the previous screen and looks up the catalogue', async () => {
    jest.useFakeTimers();
    try {
      const pending: {
        resolve: (hits: CatalogHit[]) => void;
        reject: (error: Error) => void;
      }[] = [];
      const careApi = idleCareApi({
        search: jest.fn(
          () =>
            new Promise<CatalogHit[]>((resolve, reject) => {
              pending.push({ resolve, reject });
            }),
        ),
      });
      const homeApi = idleHomeApi();
      jest.mocked(homeApi.updateLine).mockRejectedValueOnce(new Error('cart'));
      const view = renderSearch(careApi, homeApi);
      fireEvent.press(view.getByLabelText('open search'));
      expect(view.getByLabelText(searchFieldLabel)).toHaveProp('value', 'Telma');
      expect(view.getByLabelText(searchLoading)).toBeTruthy();
      await act(async () => {
        pending[0]?.resolve([hit('Telma', 1)]);
      });
      expect(view.getAllByText('Telma').length).toBeGreaterThan(0);

      fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Calcium');
      expect(careApi.search).toHaveBeenCalledTimes(1);
      expect(view.getAllByText('Telma').length).toBeGreaterThan(0);
      await pauseTyping();
      expect(careApi.search).toHaveBeenCalledTimes(2);
      expect(view.getAllByText('Telma').length).toBeGreaterThan(0);
      expect(view.getByLabelText(searchLoading)).toBeTruthy();
      await act(async () => {
        pending[1]?.resolve([
          hit('Calcium', 2, {
            price: 80,
            rxRequired: true,
            image: 'https://img.example/calcium.jpg',
          }),
          hit('Zinc', 3, {
            price: 50,
            onlinePrice: '40.50',
            composition: 'Paracetamol (650mg)',
            pack: 'Strip of 15 tablets',
            productForm: 'Tablet',
            marketerName: 'GSK',
          }),
        ]);
      });
      expect(view.getAllByText('Calcium')).toHaveLength(2);
      expect(view.queryByText('Telma')).toBeNull();
      expect(
        view
          .UNSAFE_getAllByType(Image)
          .some((node) => node.props.source.uri === 'https://img.example/calcium.jpg'),
      ).toBe(true);
      expect(view.getByText(rupeeAmount(80))).toBeTruthy();
      expect(view.getByText(rupeeAmount(40.5))).toBeTruthy();
      expect(view.getByText(rupeeAmount(50))).toBeTruthy();
      expect(
        view.getByText('Paracetamol (650mg) · Strip of 15 tablets · Tablet · GSK'),
      ).toBeTruthy();
      expect(view.getByText(offLabel(19))).toBeTruthy();
      expect(view.getByText(searchRxNote)).toBeTruthy();
      expect(view.getByLabelText(allFilterLabel(2))).toHaveProp('accessibilityState', {
        selected: true,
      });
      fireEvent.press(view.getByLabelText(searchFilterCount(searchFilterOtc, 1)));
      expect(view.queryByLabelText(searchAddLabel('Calcium'))).toBeNull();
      expect(view.getByLabelText(searchAddLabel('Zinc'))).toBeTruthy();
      expect(view.queryByText(searchRxNote)).toBeNull();
      fireEvent.press(view.getByLabelText(searchFilterCount(searchFilterRx, 1)));
      expect(view.getByLabelText(searchAddLabel('Calcium'))).toBeTruthy();
      expect(view.queryByLabelText(searchAddLabel('Zinc'))).toBeNull();
      fireEvent.press(view.getByLabelText(searchFilterCount(searchFilterDeal, 1)));
      expect(view.getByLabelText(searchAddLabel('Zinc'))).toBeTruthy();
      fireEvent.press(view.getByLabelText(allFilterLabel(2)));
      expect(view.getAllByLabelText(/Add /).map((node) => node.props.accessibilityLabel)).toEqual([
        searchAddLabel('Calcium'),
        searchAddLabel('Zinc'),
      ]);
      fireEvent.press(view.getByLabelText(searchSort));
      fireEvent.press(view.getByLabelText('Dismiss sheet'));
      fireEvent.press(view.getByLabelText(searchSort));
      fireEvent.press(view.getByLabelText(searchSortPriceAsc));
      expect(view.getAllByLabelText(/Add /).map((node) => node.props.accessibilityLabel)).toEqual([
        searchAddLabel('Zinc'),
        searchAddLabel('Calcium'),
      ]);
      fireEvent.press(view.getByLabelText(searchSort));
      fireEvent.press(view.getByLabelText(searchSortName));
      await act(async () => {
        fireEvent.press(view.getByLabelText(searchAddLabel('Calcium')));
      });
      expect(view.getByText('cart')).toBeTruthy();
      await act(async () => {
        fireEvent.press(view.getByLabelText(searchAddLabel('Calcium')));
      });
      expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'CARE2', 1);
      expect(view.queryByText('cart')).toBeNull();
      expect(view.queryByLabelText(searchAddLabel('Calcium'))).toBeNull();
      expect(view.getByLabelText('+')).toBeTruthy();
      await act(async () => {
        fireEvent.press(view.getByLabelText('+'));
      });
      expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'CARE2', 2);
      fireEvent.press(view.getByLabelText(cartBarLabel(cartBarItems(2), '₹20')));
      expect(view.getByText('cart page')).toBeTruthy();
      fireEvent.press(view.getByText('cart page'));
      await act(async () => {
        fireEvent.press(view.getByLabelText('-'));
      });
      await act(async () => {
        fireEvent.press(view.getByLabelText('-'));
      });
      expect(homeApi.removeLine).toHaveBeenCalledWith('access', 'CARE2');
      expect(view.getByLabelText(searchAddLabel('Calcium'))).toBeTruthy();
      fireEvent.press(view.getByLabelText('Open Calcium photo'));
      expect(view.getByText('opened CARE2')).toBeTruthy();
      fireEvent.press(view.getByLabelText('back from Product'));
      fireEvent.press(view.getByLabelText(searchUpload));
      fireEvent.press(view.getByLabelText('back from Prescriptions'));
      fireEvent.press(view.getByText(searchRequest));
      fireEvent.press(view.getByLabelText('back from MedicineRequests'));
      fireEvent.press(view.getByText(searchFooterUpload));
      fireEvent.press(view.getByLabelText('back from UploadPrescription'));

      fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'C');
      expect(view.getAllByText('Calcium').length).toBeGreaterThan(0);
      await pauseTyping();
      expect(view.getByText(searchIdleTitle)).toBeTruthy();
      expect(view.queryByText('Calcium')).toBeNull();
      fireEvent.press(view.getByLabelText('Pain relief'));

      fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Zz');
      await pauseTyping();
      await act(async () => {
        pending[2]?.resolve([]);
        pending[3]?.resolve([]);
      });
      expect(view.getByText(noResultsTitle('Zz'))).toBeTruthy();
      fireEvent.press(view.getByLabelText(searchRequest));
      fireEvent.press(view.getByLabelText('back from MedicineRequests'));
      fireEvent.press(view.getAllByLabelText(searchUpload)[1]);
      fireEvent.press(view.getByLabelText('back from UploadPrescription'));
      fireEvent.press(view.getAllByLabelText('Fever')[0]);

      fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Err');
      await pauseTyping();
      await act(async () => {
        pending[4]?.resolve([]);
        pending[5]?.reject(new Error('down'));
      });
      expect(view.getByText(searchFailed)).toBeTruthy();

      fireEvent.press(view.getByLabelText(searchClear));
      expect(view.getByText(searchIdleTitle)).toBeTruthy();
      fireEvent.press(view.getByLabelText(searchBack));
      expect(view.getByLabelText('open search')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('hides filters the results cannot satisfy', async () => {
    const pending: { resolve: (hits: CatalogHit[]) => void }[] = [];
    const careApi = idleCareApi({
      search: jest.fn(
        () =>
          new Promise<CatalogHit[]>((resolve) => {
            pending.push({ resolve });
          }),
      ),
    });
    const view = renderSearch(careApi);
    fireEvent.press(view.getByLabelText('open search'));
    pending[0]?.resolve([hit('Telma', 1, { rxRequired: true })]);
    expect(await view.findByLabelText(searchFilterCount(searchFilterRx, 1))).toBeTruthy();
    expect(view.queryByLabelText(/^No prescription/)).toBeNull();
    expect(view.queryByLabelText(/^15% off/)).toBeNull();
  });

  it('shows another page of results', async () => {
    const pending: { resolve: (hits: CatalogHit[]) => void }[] = [];
    const careApi = idleCareApi({
      search: jest.fn(
        () =>
          new Promise<CatalogHit[]>((resolve) => {
            pending.push({ resolve });
          }),
      ),
    });
    const view = renderSearch(careApi);
    fireEvent.press(view.getByLabelText('open search'));
    const hits = ['Zinc', 'Aspirin', 'Calcium', 'Dolo', 'Emeset', 'Fever'].map((name, index) =>
      hit(name, index, { rxRequired: true }),
    );
    pending[0]?.resolve(hits);
    expect(await view.findByText('Zinc')).toBeTruthy();
    expect(view.queryByText('Fever')).toBeNull();
    fireEvent.press(view.getByLabelText(showMoreLabel(6, 5)));
    expect(view.getByText('Fever')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open Fever'));
    expect(view.getByText('opened CARE5')).toBeTruthy();
  });
});
