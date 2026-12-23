import { act, fireEvent, waitForElementToBeRemoved } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, Text } from 'react-native';

import {
  idleCareApi,
  idleHomeApi,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import type { CareApi } from '../../../care/api/care.api';
import type { CatalogHit, CatalogPage } from '../../../care/types/care';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import type { HomeApi } from '../../api/home.api';
import type { AppSection } from '../../types/home';
import { initialHomeState } from '../../store/home.slice';
import {
  categoryCatalogLine,
  categoryCheckoutNote,
  categoryDisclaimer,
  categoryEmpty,
  categoryEyebrow,
  categoryHome,
  categoryLoading,
  categoryMoreLabel,
  categoryPrescriptionLine,
  categoryRecommended,
  offLabel,
  otherStoresLabel,
  rupeeAmount,
  searchAddLabel,
  searchFailed,
  searchScreenTitle,
  searchSortPriceAsc,
  searchSortPriceDesc,
  tryAgain,
} from '../../utils/copy';
import { openProductLabel } from '../../utils/product';
import { CategoryListingScreen } from './CategoryListingScreen';
import { cartBarItems, cartBarLabel } from '../../utils/copy';

function hit(name: string, extra: Partial<CatalogHit> = {}): CatalogHit {
  return {
    productId: name,
    name,
    price: 10,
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

const belt = hit('Lumbo Belt', {
  price: 870,
  image: 'https://cdn.example/belt.jpg',
  marketerName: 'Moov',
  pack: 'Box of 1 Belt',
  onlineMrp: '870.00',
  onlinePrice: '740.00',
});
const spray = hit('Volini Spray', { price: 61, rxRequired: true, marketerName: 'Volini' });

function section(name: string, position: number): AppSection {
  return {
    id: name,
    title: 'Health',
    position,
    image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
    banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
    categories: [
      {
        id: `${name}-category`,
        category: name,
        position: 0,
        images: [
          { id: `${name}-image`, contentType: 'image/jpeg', url: 'https://cdn.example/item.jpg' },
        ],
      },
    ],
  };
}

const Stack = createNativeStackNavigator<DashboardStackParamList>();

function Origin() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="open category"
      onPress={() => navigation.navigate('CategoryListing', { category: 'Pain' })}
    />
  );
}

function SearchStub() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="close search"
      onPress={() => navigation.goBack()}
    >
      <Text>search open</Text>
    </Pressable>
  );
}

function ProductStub() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="close product"
      onPress={() => navigation.goBack()}
    >
      <Text>product open</Text>
    </Pressable>
  );
}

function renderListing(careApi: CareApi, sections: AppSection[], homeApi: HomeApi = idleHomeApi()) {
  const state = signedInState();
  state.home = { ...initialHomeState, sections };
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Origin} />
        <Stack.Screen name="CategoryListing" component={CategoryListingScreen} />
        <Stack.Screen name="Cart">
          {({ navigation }) => <Text onPress={() => navigation.goBack()}>cart page</Text>}
        </Stack.Screen>
        <Stack.Screen name="Search" component={SearchStub} />
        <Stack.Screen name="Product" component={ProductStub} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, homeApi, preloadedState: state },
  );
}

describe('CategoryListingScreen', () => {
  it('lists every page, sorts by price, and opens another store', async () => {
    const careApi = idleCareApi({
      browse: jest.fn(async (_token: string, category: string, page: number) => {
        if (category === 'Skin') return { items: [hit('Cream', { pack: 'Tube' })], total: 1 };
        if (page === 1) return { items: [belt], total: 2 };
        return { items: [spray], total: 2 };
      }),
    });
    const homeApi = idleHomeApi();
    jest.mocked(homeApi.updateLine).mockRejectedValueOnce(new Error('cart'));
    const view = renderListing(
      careApi,
      [section('Skin', 1), section('Pain', 0), section('Baby', 2)],
      homeApi,
    );
    fireEvent.press(view.getByLabelText('open category'));
    expect(view.getByLabelText(categoryLoading)).toBeTruthy();
    expect(await view.findByText(categoryCatalogLine(2, 1))).toBeTruthy();
    expect(view.getByText(categoryPrescriptionLine(1, 0))).toBeTruthy();
    expect(view.getByText(categoryEyebrow)).toBeTruthy();
    expect(view.getByText(categoryCheckoutNote)).toBeTruthy();
    expect(view.getByText('Pain')).toBeTruthy();
    expect(view.getByText('Box of 1 Belt · Moov')).toBeTruthy();
    expect(view.getByText(offLabel(15))).toBeTruthy();
    expect(view.getByText(rupeeAmount(740))).toBeTruthy();
    expect(view.getByText(rupeeAmount(870))).toBeTruthy();
    expect(view.queryByText('Volini Spray')).toBeNull();
    expect(careApi.browse).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(categoryMoreLabel(1)));
    expect(await view.findByText('Volini Spray')).toBeTruthy();
    expect(view.getByText(categoryCatalogLine(2, 2))).toBeTruthy();
    expect(view.getByText(categoryPrescriptionLine(1, 1))).toBeTruthy();
    expect(view.queryByLabelText(categoryMoreLabel(1))).toBeNull();
    expect(view.getByText(categoryDisclaimer)).toBeTruthy();
    expect(view.getByText(otherStoresLabel)).toBeTruthy();
    expect(view.getAllByLabelText(/^Add /).map((node) => node.props.accessibilityLabel)).toEqual([
      searchAddLabel(belt.name),
      searchAddLabel(spray.name),
    ]);
    fireEvent.press(view.getByLabelText(searchSortPriceAsc));
    expect(view.getAllByLabelText(/^Add /).map((node) => node.props.accessibilityLabel)).toEqual([
      searchAddLabel(spray.name),
      searchAddLabel(belt.name),
    ]);
    fireEvent.press(view.getByLabelText(searchSortPriceDesc));
    expect(view.getAllByLabelText(/^Add /).map((node) => node.props.accessibilityLabel)).toEqual([
      searchAddLabel(belt.name),
      searchAddLabel(spray.name),
    ]);
    fireEvent.press(view.getByLabelText(categoryRecommended));
    expect(view.getByLabelText(categoryRecommended).props.accessibilityState).toEqual({
      selected: true,
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(searchAddLabel(belt.name)));
    });
    expect(view.getByText('cart')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(searchAddLabel(belt.name)));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', belt.productId, 1);
    expect(view.queryByText('cart')).toBeNull();
    expect(view.queryByLabelText(searchAddLabel(belt.name))).toBeNull();
    expect(view.getByLabelText(searchAddLabel(spray.name))).toBeTruthy();
    expect(view.getByLabelText('+')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText('+'));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', belt.productId, 2);
    fireEvent.press(view.getByLabelText(cartBarLabel(cartBarItems(2), '₹20')));
    expect(view.getByText('cart page')).toBeTruthy();
    fireEvent.press(view.getByText('cart page'));
    await act(async () => {
      fireEvent.press(view.getByLabelText('-'));
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText('-'));
    });
    expect(homeApi.removeLine).toHaveBeenCalledWith('access', belt.productId);
    expect(view.getByLabelText(searchAddLabel(belt.name))).toBeTruthy();
    fireEvent.press(view.getByLabelText('Skin'));
    expect(await view.findByText(categoryCatalogLine(1, 0))).toBeTruthy();
    expect(view.getByText(categoryPrescriptionLine(1, 0))).toBeTruthy();
    expect(view.getByText('Cream')).toBeTruthy();
    expect(view.getByText('Tube')).toBeTruthy();
    expect(view.queryByText(offLabel(15))).toBeNull();
    fireEvent.press(view.getByLabelText(openProductLabel('Cream')));
    expect(view.getByText('product open')).toBeTruthy();
    fireEvent.press(view.getByLabelText('close product'));
    expect(view.getByText('Cream')).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchScreenTitle));
    expect(view.getByText('search open')).toBeTruthy();
    fireEvent.press(view.getByLabelText('close search'));
    fireEvent.press(view.getByLabelText(categoryHome));
    expect(view.getByLabelText('open category')).toBeTruthy();
  });

  it('shows an empty category and retries a refused catalog', async () => {
    let calls = 0;
    const careApi = idleCareApi({
      browse: jest.fn(async () => {
        calls += 1;
        if (calls === 1) throw new Error('offline');
        return { items: [], total: 0 };
      }),
    });
    const view = renderListing(careApi, []);
    fireEvent.press(view.getByLabelText('open category'));
    expect(await view.findByText(searchFailed)).toBeTruthy();
    expect(view.queryByText(otherStoresLabel)).toBeNull();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(categoryEmpty)).toBeTruthy();
    expect(view.getByText(categoryCatalogLine(0, 0))).toBeTruthy();
    expect(view.getByText(categoryPrescriptionLine(0, 0))).toBeTruthy();
    expect(view.queryByLabelText(categoryRecommended)).toBeNull();
  });

  it('loads the next catalog page only when asked', async () => {
    let release: (page: CatalogPage) => void = () => undefined;
    const careApi = idleCareApi({
      browse: jest.fn((_token: string, _category: string, page: number) => {
        if (page === 1) return Promise.resolve({ items: [belt], total: 2 });
        return new Promise<CatalogPage>((resolve) => {
          release = resolve;
        });
      }),
    });
    const view = renderListing(careApi, []);
    fireEvent.press(view.getByLabelText('open category'));
    expect(await view.findByText('Lumbo Belt')).toBeTruthy();
    expect(view.queryByLabelText(categoryLoading)).toBeNull();
    expect(view.queryByText('Volini Spray')).toBeNull();
    expect(careApi.browse).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(categoryMoreLabel(1)));
    fireEvent.press(view.getByLabelText(categoryMoreLabel(1)));
    expect(careApi.browse).toHaveBeenCalledTimes(2);
    await act(async () => {
      release({ items: [spray], total: 2 });
    });
    expect(await view.findByText('Volini Spray')).toBeTruthy();
  });

  it('keeps the first catalog page when a later page is refused', async () => {
    const careApi = idleCareApi({
      browse: jest.fn(async (_token: string, _category: string, page: number) => {
        if (page === 1) return { items: [belt], total: 2 };
        throw new Error('offline');
      }),
    });
    const view = renderListing(careApi, []);
    fireEvent.press(view.getByLabelText('open category'));
    expect(await view.findByText('Lumbo Belt')).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryMoreLabel(1)));
    expect(await view.findByText('offline')).toBeTruthy();
    expect(view.getByText('Lumbo Belt')).toBeTruthy();
    expect(view.queryByText(searchFailed)).toBeNull();
  });

  it('stops asking for more when the next catalog page is empty', async () => {
    const careApi = idleCareApi({
      browse: jest.fn(async (_token: string, _category: string, page: number) => {
        if (page === 1) return { items: [belt], total: 3 };
        return { items: [], total: 3 };
      }),
    });
    const view = renderListing(careApi, []);
    fireEvent.press(view.getByLabelText('open category'));
    expect(await view.findByText('Lumbo Belt')).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryMoreLabel(2)));
    await waitForElementToBeRemoved(() => view.queryByLabelText(categoryMoreLabel(2)));
    expect(view.getByText('Lumbo Belt')).toBeTruthy();
  });

  it('ignores a later catalog page that resolves after the category changes', async () => {
    let release: (page: CatalogPage) => void = () => undefined;
    const careApi = idleCareApi({
      browse: jest.fn((_token: string, category: string, page: number) => {
        if (category === 'Skin') return Promise.resolve({ items: [hit('Cream')], total: 1 });
        if (page === 1) return Promise.resolve({ items: [belt], total: 2 });
        return new Promise<CatalogPage>((resolve) => {
          release = resolve;
        });
      }),
    });
    const view = renderListing(careApi, [section('Skin', 0)]);
    fireEvent.press(view.getByLabelText('open category'));
    expect(await view.findByText('Lumbo Belt')).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryMoreLabel(1)));
    fireEvent.press(view.getByLabelText('Skin'));
    expect(await view.findByText('Cream')).toBeTruthy();
    await act(async () => {
      release({ items: [spray], total: 2 });
    });
    expect(view.queryByText('Volini Spray')).toBeNull();
    expect(view.getByText('Cream')).toBeTruthy();
  });

  it('ignores a listing that resolves after the screen closes', async () => {
    let release: (page: CatalogPage) => void = () => undefined;
    const careApi = idleCareApi({
      browse: jest.fn(
        () =>
          new Promise<CatalogPage>((resolve) => {
            release = resolve;
          }),
      ),
    });
    const view = renderListing(careApi, []);
    fireEvent.press(view.getByLabelText('open category'));
    expect(view.getByLabelText(categoryLoading)).toBeTruthy();
    view.unmount();
    await act(async () => {
      release({ items: [], total: 0 });
    });
  });
});
