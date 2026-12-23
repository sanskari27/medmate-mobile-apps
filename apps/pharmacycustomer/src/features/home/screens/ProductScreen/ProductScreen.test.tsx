import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, Share, Text } from 'react-native';

import {
  idleCareApi,
  idleHomeApi,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import type { CareApi } from '../../../care/api/care.api';
import type { CatalogHit, ProductDetail, ProductOffer } from '../../../care/types/care';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { rupeeAmount, searchAddLabel, searchBack, searchFailed } from '../../utils/copy';
import {
  availabilityTitle,
  offLabel,
  openProductLabel,
  photoLabel,
  productAddToCart,
  productEmpty,
  productFailed,
  productLoading,
  productBestPrice,
  productCompare,
  productNeedsPrescription,
  productNoPrescription,
  productRxNote,
  productShare,
  productTabLabel,
  productTryAgain,
  showAllPharmacies,
} from '../../utils/product';
import { ProductScreen } from './ProductScreen';
import { heroHeight } from './ProductScreen.styles';
import { cartBarItems, cartBarLabel } from '../../utils/copy';

function offer(extra: Partial<ProductOffer> = {}): ProductOffer {
  return {
    pharmacyId: 'near',
    pharmacyName: 'HealthFirst Chemist',
    distanceKm: 0.8,
    onlineMrp: '44.00',
    onlinePrice: '38.00',
    deliveryCharge: { amount: '0.00', distanceKm: 0.8 },
    licenceNumber: 'KA-1',
    pharmacistName: 'Meena Rao',
    city: 'Bengaluru',
    closesOn: '21:00',
    closed: false,
    ...extra,
  };
}

function similar(name: string, id: string, extra: Partial<CatalogHit> = {}): CatalogHit {
  return {
    productId: id,
    name,
    price: 71,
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

function richProduct(): ProductDetail {
  return {
    productId: 'MOOV1',
    name: 'Moov',
    marketerName: 'Reckitt',
    pack: 'Tube of 10 gm Gel',
    productForm: 'Gel',
    composition: 'Diclofenac (1% w/w)',
    rxRequired: false,
    categories: ['Fever & Pain'],
    images: ['https://img.example/moov-1.png', 'https://img.example/moov-2.png'],
    introduction: 'Soothes pain',
    benefits: null,
    howToUse: 'Apply a thin layer',
    ifMiss: null,
    storage: null,
    mrp: '44.00',
    uses: [],
    sideEffects: [],
    safety: [{ topic: 'Pregnancy', level: 'caution', detail: 'Ask a doctor' }],
    questions: [{ question: 'How often?', answer: 'Twice a day' }],
    offers: [
      offer(),
      offer({
        pharmacyId: 'far',
        pharmacyName: 'Lakshmi Pharma',
        distanceKm: 4.2,
        onlinePrice: '40.00',
        deliveryCharge: { amount: '20.00', distanceKm: 4.2 },
      }),
      offer({ pharmacyId: 'mid', pharmacyName: 'Sri Sai Medicals', distanceKm: 1.2 }),
      offer({ pharmacyId: 'last', pharmacyName: 'Fourth Pharmacy', distanceKm: 5 }),
    ],
    similar: [
      similar('Volini', 'VOL1', {
        image: 'https://img.example/volini.png',
        pack: 'Pump bottle',
        onlineMrp: '71.00',
        onlinePrice: '61.00',
        price: 71,
      }),
      similar('Zandu', 'ZAN1'),
    ],
  };
}

function bareProduct(): ProductDetail {
  return {
    productId: 'BARE',
    name: 'Plain Soap',
    marketerName: null,
    pack: null,
    productForm: null,
    composition: null,
    rxRequired: true,
    categories: [],
    images: [],
    introduction: null,
    benefits: null,
    howToUse: null,
    ifMiss: null,
    storage: null,
    mrp: '44.00',
    uses: [],
    sideEffects: [],
    safety: [],
    questions: [],
    offers: [],
    similar: [],
  };
}

function shortProduct(): ProductDetail {
  return {
    ...bareProduct(),
    productId: 'SHORT',
    name: 'Short Gel',
    offers: [
      offer({
        pharmacyId: 'only',
        pharmacyName: 'Only Pharmacy',
        licenceNumber: null,
        pharmacistName: null,
        city: null,
        closesOn: null,
        onlinePrice: '44.00',
        onlineMrp: '44.00',
      }),
    ],
  };
}

const Stack = createNativeStackNavigator<DashboardStackParamList>();

let nextProductId = 'MOOV1';

function Origin() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="open product"
      onPress={() => navigation.navigate('Product', { productId: nextProductId })}
    />
  );
}

function renderProduct(careApi: CareApi, productId: string, homeApi = idleHomeApi()) {
  nextProductId = productId;
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Origin} />
        <Stack.Screen name="Product" component={ProductScreen} />
        <Stack.Screen name="Cart">{() => <Text>cart page</Text>}</Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, homeApi, preloadedState: signedInState() },
  );
}

describe('ProductScreen', () => {
  it('ignores a product that arrives after leaving', async () => {
    let resolve: ((detail: ProductDetail) => void) | undefined;
    const careApi = idleCareApi({
      product: jest.fn(
        () =>
          new Promise<ProductDetail>((done) => {
            resolve = done;
          }),
      ),
    });
    const view = renderProduct(careApi, 'MOOV1');
    fireEvent.press(view.getByLabelText('open product'));
    expect(view.getByLabelText(productLoading)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchBack));
    expect(view.getByLabelText('open product')).toBeTruthy();
    await act(async () => {
      resolve?.(richProduct());
    });
  });

  it('keeps the clock readable once the photo has scrolled away', async () => {
    const careApi = idleCareApi({ product: jest.fn(async () => richProduct()) });
    const view = renderProduct(careApi, 'MOOV1');
    fireEvent.press(view.getByLabelText('open product'));
    const page = await view.findByTestId('product-scroll');
    const scrollTo = (y: number) =>
      fireEvent.scroll(page, { nativeEvent: { contentOffset: { x: 0, y } } });
    expect(view.queryByTestId('product-status-fill')).toBeNull();
    scrollTo(heroHeight);
    expect(view.getByTestId('product-status-fill')).toBeTruthy();
    scrollTo(0);
    expect(view.queryByTestId('product-status-fill')).toBeNull();
  });

  it('retries a failed read, adds the product and similar items to the cart', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    let calls = 0;
    const careApi = idleCareApi({
      product: jest.fn(async (_token: string, id: string) => {
        calls += 1;
        if (calls === 1) throw new Error('offline');
        return id === 'VOL1' ? bareProduct() : richProduct();
      }),
    });
    const homeApi = idleHomeApi();
    jest.mocked(homeApi.updateLine).mockRejectedValueOnce(new Error('cart full'));
    const view = renderProduct(careApi, 'MOOV1', homeApi);
    fireEvent.press(view.getByLabelText('open product'));
    expect(await view.findByText(productFailed)).toBeTruthy();
    fireEvent.press(view.getByLabelText(productTryAgain));
    expect(await view.findByText('Moov')).toBeTruthy();
    expect(view.getByText(availabilityTitle(4))).toBeTruthy();
    expect(view.getByText(productCompare)).toBeTruthy();
    expect(view.getAllByText(productBestPrice).length).toBeGreaterThan(0);
    expect(view.getAllByText(rupeeAmount(38)).length).toBeGreaterThan(0);
    expect(view.getByText(productNoPrescription)).toBeTruthy();
    expect(view.queryByText(productRxNote, { exact: false })).toBeNull();
    expect(view.getAllByText(offLabel(14)).length).toBeGreaterThan(0);
    expect(view.getByLabelText(photoLabel('Moov', 0, 2))).toBeTruthy();
    expect(view.getByLabelText(photoLabel('Moov', 1, 2))).toBeTruthy();
    expect(view.queryByText('Fourth Pharmacy')).toBeNull();
    fireEvent.press(view.getByLabelText(showAllPharmacies(4)));
    expect(view.getByText('Fourth Pharmacy')).toBeTruthy();
    expect(view.getByText('₹20 delivery')).toBeTruthy();
    expect(view.getAllByText('No delivery fee').length).toBeGreaterThan(0);
    fireEvent.press(view.getByLabelText(productTabLabel.how));
    expect(view.getByText('Apply a thin layer')).toBeTruthy();
    fireEvent.press(view.getByLabelText(productTabLabel.safety));
    expect(view.getByText('Pregnancy (caution): Ask a doctor')).toBeTruthy();
    fireEvent.press(view.getByLabelText(productTabLabel.faqs));
    expect(view.getByText('How often?')).toBeTruthy();
    expect(view.queryByText('Twice a day')).toBeNull();
    fireEvent.press(view.getByLabelText('How often?'));
    expect(view.getByLabelText('How often?')).toHaveProp('accessibilityState', { expanded: true });
    expect(view.getByText('Twice a day')).toBeTruthy();
    fireEvent.press(view.getByLabelText('How often?'));
    expect(view.getByLabelText('How often?')).toHaveProp('accessibilityState', { expanded: false });
    expect(view.queryByText('Twice a day')).toBeNull();
    fireEvent.press(view.getByLabelText(productTabLabel.overview));
    expect(view.getByText('Soothes pain')).toBeTruthy();
    expect(view.getByText('Drug licence KA-1')).toBeTruthy();
    expect(view.getAllByText('Open till 21:00').length).toBeGreaterThan(0);
    expect(view.queryByLabelText('Search')).toBeNull();
    expect(view.queryByLabelText('Save')).toBeNull();
    fireEvent.press(view.getByLabelText(productShare));
    expect(share).toHaveBeenCalledWith({ message: 'Moov' });
    await act(async () => {
      fireEvent.press(view.getByLabelText(productAddToCart));
    });
    expect(view.getByText('cart full')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(productAddToCart));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'MOOV1', 1);
    expect(view.queryByLabelText(productAddToCart)).toBeNull();
    expect(view.getByLabelText('+')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText('+'));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'MOOV1', 2);
    await act(async () => {
      fireEvent.press(view.getByLabelText('-'));
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText('-'));
    });
    expect(homeApi.removeLine).toHaveBeenCalledWith('access', 'MOOV1');
    await act(async () => {
      fireEvent.press(view.getByLabelText(searchAddLabel('Volini')));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'VOL1', 1);
    await act(async () => {
      fireEvent.press(view.getByLabelText(searchAddLabel('Zandu')));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'ZAN1', 1);
    expect(view.queryByLabelText(searchAddLabel('Volini'))).toBeNull();
    expect(view.queryByLabelText(searchAddLabel('Zandu'))).toBeNull();
    fireEvent.press(view.getByLabelText(openProductLabel('Volini')));
    expect(await view.findByText('Plain Soap')).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartBarLabel(cartBarItems(2), '₹20')));
    expect(await view.findByText('cart page')).toBeTruthy();
    share.mockRestore();
  });

  it('shows a product with no nearby pharmacy and one with a single listing', async () => {
    const careApi = idleCareApi({
      product: jest.fn(async (_token: string, id: string) =>
        id === 'SHORT' ? shortProduct() : bareProduct(),
      ),
    });
    const homeApi = idleHomeApi();
    const view = renderProduct(careApi, 'BARE', homeApi);
    fireEvent.press(view.getByLabelText('open product'));
    expect(await view.findByText('Plain Soap')).toBeTruthy();
    expect(view.getByText(productNeedsPrescription)).toBeTruthy();
    expect(view.getByText(productRxNote, { exact: false })).toBeTruthy();
    expect(view.getAllByText(rupeeAmount(44)).length).toBeGreaterThan(0);
    expect(view.queryByText(availabilityTitle(1))).toBeNull();
    expect(view.getAllByText(productEmpty).length).toBeGreaterThan(0);
    fireEvent.press(view.getByLabelText(productTabLabel.how));
    fireEvent.press(view.getByLabelText(productTabLabel.safety));
    fireEvent.press(view.getByLabelText(productTabLabel.faqs));
    expect(view.getAllByText(productEmpty).length).toBeGreaterThan(0);
    fireEvent.press(view.getByLabelText(searchBack));
    const again = renderProduct(careApi, 'SHORT', homeApi);
    fireEvent.press(again.getByLabelText('open product'));
    expect(await again.findByText('Short Gel')).toBeTruthy();
    expect(again.getByText(availabilityTitle(1))).toBeTruthy();
    expect(again.getAllByText('Only Pharmacy').length).toBeGreaterThan(0);
    expect(again.queryByLabelText(showAllPharmacies(1))).toBeNull();
    expect(again.queryByText('Drug licence KA-1')).toBeNull();
    await act(async () => {
      fireEvent.press(again.getByLabelText(productAddToCart));
    });
    expect(homeApi.updateLine).toHaveBeenCalledWith('access', 'SHORT', 1);
    expect(again.getByLabelText('+')).toBeTruthy();
    expect(again.queryByLabelText(productAddToCart)).toBeNull();
    expect(again.queryByText(searchFailed)).toBeNull();
    fireEvent.press(again.getByLabelText(searchBack));
    expect(again.getByLabelText('open product')).toBeTruthy();
  });
});
