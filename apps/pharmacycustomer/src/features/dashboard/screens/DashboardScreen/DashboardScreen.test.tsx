import { NavigationContainer } from '@react-navigation/native';
import { fireEvent, waitFor } from '@testing-library/react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { RootState } from '../../../../store/root.reducer';
import { initialAddressState } from '../../../address/store/address.slice';
import { careBack, everyoneLabel } from '../../../care/utils/copy';
import type { NearbyPharmacy } from '../../../home/types/home';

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
  cartTitle,
  categoryEmpty,
  categoryHome,
  chatTitle,
  dosageTitle,
  homeTab,
  offersCheckout,
  offersEmptyTitle,
  offersRefer,
  offersSaveTitle,
  pharmacySearchLabel,
  searchBack,
  searchFieldLabel,
  searchIdleTitle,
  searchLabel,
  seeAllPharmacies,
  sourceAction,
  storeBack,
  walletAction,
} from '../../../home/utils/copy';
import { accountBack, accountTitle, referTitle } from '../../../profile/utils/copy';
import { requestsNav } from '../../../requests/utils/copy';
import { DashboardScreen } from './DashboardScreen';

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
};

describe('DashboardScreen', () => {
  it('opens on Home and can show Cart, Dosage, and Chat', async () => {
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        homeApi: idleHomeApi({ listNearby: jest.fn(async () => [pharmacy]) }),
        preloadedState: atHome(),
      },
    );
    expect(view.getByLabelText(`${homeTab}, tab, 1 of 4`)).toBeTruthy();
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
    fireEvent.press(view.getByLabelText('Fever & pain'));
    expect(await view.findByText(categoryEmpty)).toBeTruthy();
    fireEvent.press(view.getByLabelText(categoryHome));
    fireEvent.press(view.getByLabelText(searchLabel));
    expect(await view.findByLabelText(searchFieldLabel)).toHaveProp('value', '');
    expect(view.getByText(searchIdleTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchBack));
    fireEvent.press(view.getByLabelText(`${cartTitle}, tab, 2 of 4`));
    await waitFor(() => expect(view.getAllByText(cartTitle)).toHaveLength(2));
    fireEvent.press(view.getByLabelText(dosageTitle));
    expect(await view.findByText(everyoneLabel)).toBeTruthy();
    fireEvent.press(view.getByLabelText(careBack));
    fireEvent.press(view.getByLabelText(`${chatTitle}, tab, 4 of 4`));
    await waitFor(() => expect(view.getAllByText(chatTitle)).toHaveLength(2));
    fireEvent.press(view.getByLabelText(`${homeTab}, tab, 1 of 4`));
    expect(view.getByLabelText(`${homeTab}, tab, 1 of 4`)).toHaveProp('accessibilityState', {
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
    expect(await view.findByText(offersSaveTitle)).toBeTruthy();
    expect(view.getByText(offersEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText(walletAction(0)));
    expect(await view.findByText(offersEmptyTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(offersRefer));
    expect(await view.findByText(referTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(offersCheckout));
    await waitFor(() => expect(view.getAllByText(cartTitle).length).toBeGreaterThan(0));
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
});
