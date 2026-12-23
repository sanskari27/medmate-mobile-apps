import { NavigationContainer } from '@react-navigation/native';
import { act, fireEvent, waitFor } from '@testing-library/react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import {
  idleHomeApi,
  orderListPayload,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import type { RootState } from '../../../../store/root.reducer';
import { initialAddressState } from '../../../address/store/address.slice';
import { everyoneLabel } from '../../../care/utils/copy';
import type { AppSection, NearbyPharmacy } from '../../../home/types/home';

jest.mock('../../../../services/notifications', () => {
  const actual = jest.requireActual(
    '../../../../services/notifications',
  ) as typeof import('../../../../services/notifications');
  return {
    ...actual,
    doseAlarmOpenedApp: jest.fn(() => false),
    listenDoseAlarmTap: jest.fn(() => () => undefined),
  };
});

import { doseAlarmOpenedApp } from '../../../../services/notifications';
import {
  cartBack,
  cartBarItems,
  cartBarLabel,
  cartBarView,
  checkoutTitle,
  pharmacyTab,
  chatBack,
  categoryChipLabel,
  categoryEmpty,
  categoryHome,
  chatTitle,
  homeTab,
  offersCheckout,
  offersEmptyTitle,
  offersRefer,
  offersSaveAccent,
  pharmacySearchLabel,
  searchBack,
  searchFieldLabel,
  searchIdleTitle,
  searchLabel,
  searchUpload,
  orderAgainMyOrders,
  orderAgainReorder,
  orderAgainTitle,
  seeAllPharmacies,
  sourceAction,
  storeBack,
  walletAction,
} from '../../../home/utils/copy';
import { addressBack, addressHeadingLead, deliverTo, labelHome } from '../../../address/utils/copy';
import { ordersTitle } from '../../../home/utils/copy';
import { openProductLabel } from '../../../home/utils/product';
import { accountBack, accountTitle, referTitle } from '../../../profile/utils/copy';
import { uploadSubtitle } from '../../../prescriptions/utils/copy';
import { requestsNav } from '../../../requests/utils/copy';
import { DashboardScreen } from './DashboardScreen';
import { savePharmacyLine } from '../../../home/store/home.slice';

function atHome(): RootState {
  return {
    ...signedInState(),
    address: {
      ...initialAddressState,
      status: 'ready',
      items: [addressFixture({ selected: true })],
    },
  };
}

const pharmacy: NearbyPharmacy = {
  pharmacyId: 'pharmacy-1',
  name: 'Apollo',
  address: '12 MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  latitude: 12.97,
  longitude: 77.59,
  distanceKm: 1.2,
  acceptOnlineOrders: true,
  licenceNumber: null,
  pharmacistName: null,
  openingHours: [],
  closed: false,
  closesOn: '21:00',
  deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
  image: null,
  banner: null,
  openAllHours: false,
  opensAt: null,
};

const art = { contentType: 'image/png', url: 'https://cdn.example/art.png' };
const section: AppSection = {
  id: 'section-1',
  title: 'Medicines',
  position: 0,
  image: art,
  banner: art,
  categories: [{ id: 'pain', category: 'Pain', position: 0, images: [] }],
};

describe('DashboardScreen', () => {
  it('opens on Home and can show Pharmacy, Chat, and the pages behind them', async () => {
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({
          listSections: jest.fn(async () => [section]),
          listNearby: jest.fn(async () => [pharmacy]),
        }),
        preloadedState: atHome(),
      },
    );
    expect(view.getByLabelText(`${homeTab}, tab, 1 of 3`)).toBeTruthy();
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 500,
      text: async () => '',
      headers: { get: () => null },
      arrayBuffer: async () => new ArrayBuffer(0),
    })) as unknown as typeof fetch;
    fireEvent.press(view.getByLabelText(sourceAction));
    expect(await view.findByText(requestsNav)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    globalThis.fetch = original;
    fireEvent.press(view.getByLabelText(searchUpload));
    expect(await view.findByText(uploadSubtitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    fireEvent.press(await view.findByLabelText(categoryChipLabel('Pain')));
    expect(await view.findByText(categoryEmpty)).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryHome));
    fireEvent.press(view.getByLabelText(searchLabel));
    expect(await view.findByLabelText(searchFieldLabel)).toHaveProp('value', '');
    expect(view.getByText(searchIdleTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchBack));
    expect(view.queryByLabelText(cartBarLabel(cartBarItems(1), '₹10'))).toBeNull();
    fireEvent.press(view.getByLabelText(`${pharmacyTab}, tab, 2 of 3`));
    expect(await view.findByLabelText(pharmacySearchLabel)).toBeTruthy();
    await act(async () => {
      await view.store.dispatch(savePharmacyLine({ productId: 'moov', qty: 1 }));
    });
    fireEvent.press(view.getByLabelText(cartBarLabel(cartBarItems(1), '₹10')));
    expect(await view.findByText(checkoutTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartBack));
    fireEvent.press(view.getByLabelText(`${chatTitle}, tab, 3 of 3`));
    await waitFor(() => expect(view.getAllByText(chatTitle)).toHaveLength(2));
    expect(view.queryByText(cartBarView)).toBeNull();
    fireEvent.press(view.getByLabelText(`${homeTab}, tab, 1 of 3`));
    expect(view.getByLabelText(`${homeTab}, tab, 1 of 3`)).toHaveProp('accessibilityState', {
      selected: true,
    });
    fireEvent.press(await view.findByLabelText('Profile'));
    expect(await view.findByText(accountTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText('Apollo'));
    expect(await view.findByLabelText(storeBack)).toBeTruthy();
    fireEvent.press(view.getByLabelText(storeBack));
    fireEvent.press(await view.findByLabelText(seeAllPharmacies));
    expect(await view.findByLabelText(pharmacySearchLabel)).toBeTruthy();
  });

  it('opens orders and the address picker from home', async () => {
    const priorOrder = {
      id: 'ord-1',
      status: 'DELIVERED',
      statusNote: null,
      paymentMethod: 'COD',
      deliveryType: 'STANDARD',
      couponCode: null,
      prescriptionUploadId: null,
      lines: [
        {
          pharmacyId: 'ph-1',
          productId: 'moov',
          name: 'Moov',
          image: null,
          qty: 1,
          unitPrice: '38.00',
          lineTotal: '38.00',
          requiresPrescription: false,
        },
      ],
      pharmacies: [],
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
      payable: '38.00',
      createdAt: '2026-10-30T10:42:00Z',
      updatedAt: '2026-10-30T10:42:00Z',
      events: [],
      payment: null,
    };
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({
          listNearby: jest.fn(async () => [pharmacy]),
          listOrders: jest.fn(async () => orderListPayload([priorOrder as never])),
        }),
        preloadedState: atHome(),
      },
    );
    fireEvent.press(await view.findByLabelText(openProductLabel('Moov')));
    expect(await view.findByText('Product details')).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchBack));
    fireEvent.press(await view.findByLabelText(`${orderAgainMyOrders}. ${orderAgainTitle}`));
    expect(await view.findByText(ordersTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText(deliverTo(labelHome)));
    expect(await view.findByText(addressHeadingLead)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addressBack));
    fireEvent.press(await view.findByLabelText(`${orderAgainReorder}. Adds 1 item to your basket`));
    await waitFor(() => expect(view.getByText(checkoutTitle)).toBeTruthy());
  });

  it('opens offers from the wallet', async () => {
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({ listNearby: jest.fn(async () => [pharmacy]) }),
        preloadedState: atHome(),
      },
    );
    fireEvent.press(await view.findByLabelText(walletAction(0)));
    expect(await view.findByText(offersSaveAccent)).toBeTruthy();
    expect(view.getByText(offersEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText(walletAction(0)));
    expect(await view.findByText(offersEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(offersRefer));
    expect(await view.findByText(referTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(offersCheckout));
    await waitFor(() => expect(view.getByText(checkoutTitle)).toBeTruthy());
  });

  it('opens Dosage when a dose alarm launched the app', async () => {
    jest.mocked(doseAlarmOpenedApp).mockReturnValue(true);
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({ listNearby: jest.fn(async () => [pharmacy]) }),
        preloadedState: atHome(),
      },
    );
    expect(await view.findByText(everyoneLabel)).toBeTruthy();
    jest.mocked(doseAlarmOpenedApp).mockReturnValue(false);
  });

  it('opens a support thread from chat', async () => {
    const detail = {
      id: 'case-1',
      ticketNumber: 'TKT-9',
      subject: 'Late order',
      category: 'Orders',
      status: 'open',
      assigneeName: null,
      createdAt: '2026-12-06T10:00:00.000Z',
      resolvedAt: null,
      messages: [],
    };
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async (input: RequestInfo) => {
      const url = String(input);
      const body = url.includes('/support/cases/case-1')
        ? detail
        : { cases: [detail], page: 1, size: 25, total: 1 };
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(body),
        headers: { get: () => null },
        arrayBuffer: async () => new ArrayBuffer(0),
      };
    }) as unknown as typeof fetch;
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      { preloadedState: atHome() },
    );
    fireEvent.press(view.getByLabelText(`${chatTitle}, tab, 3 of 3`));
    fireEvent.press(await view.findByLabelText('Late order, TKT-9'));
    expect(await view.findByLabelText(chatBack)).toBeTruthy();
    fireEvent.press(view.getByLabelText(chatBack));
    globalThis.fetch = original;
  });
});
