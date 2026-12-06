import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

import {
  publishOfferHint,
  publishOrderRefresh,
  resetOrderRefresh,
} from '../../../../services/push/target';
import { publishRideOffer, resetRideOffers } from '../../../../services/ride-offer/state';

import {
  accountFallback,
  accountIntro,
  accountName,
  accountTab,
  earningIntro,
  earningTab,
  emptyEarningBody,
  emptyEarningTitle,
  emptyOrdersBody,
  emptyOrdersTitle,
  newDeliveryReady,
  offerDistance,
  goOnlineLabel,
  homeGreeting,
  homeTab,
  offlineMeta,
  ordersIntro,
  ordersTab,
  rideOfferTitle,
  riderInitials,
  riderTabCount,
} from '../../utils/copy';
import { DashboardScreen } from './DashboardScreen';

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const flush = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderScreen(ui: ReactNode, metrics = tall) {
  return render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
}

function tabLabel(name: string, place: number): string {
  return `${name}, tab, ${place} of ${riderTabCount}`;
}

describe('DashboardScreen', () => {
  it('opens on Home and switches across Orders, Earning, and Account', async () => {
    expect(homeGreeting(null)).toBe('Hi');
    expect(homeGreeting('  ')).toBe('Hi');
    expect(homeGreeting(' Imran Pasha ')).toBe('Hi, Imran');
    expect(riderInitials('Imran Pasha')).toBe('IP');
    expect(riderInitials(null)).toBe('R');
    expect(accountName(null)).toBe(accountFallback);
    expect(accountName('  ')).toBe(accountFallback);
    expect(accountName(' Imran Pasha ')).toBe('Imran Pasha');

    const named = renderScreen(<DashboardScreen name="Imran Pasha" />);
    expect(named.getByRole('header', { name: 'Hi, Imran' })).toBeTruthy();
    expect(named.getByText(offlineMeta)).toBeTruthy();
    expect(named.getByLabelText(goOnlineLabel)).toBeTruthy();
    expect(named.getByLabelText(tabLabel(homeTab, 1)).props.accessibilityState).toEqual({
      selected: true,
    });

    fireEvent.press(named.getByLabelText(tabLabel(ordersTab, 2)));
    expect(await named.findByRole('header', { name: ordersTab })).toBeTruthy();
    expect(named.getByText(ordersIntro)).toBeTruthy();
    expect(named.getByText(emptyOrdersTitle)).toBeTruthy();
    expect(named.getByText(emptyOrdersBody)).toBeTruthy();

    fireEvent.press(named.getByLabelText(tabLabel(earningTab, 3)));
    expect(await named.findByRole('header', { name: earningTab })).toBeTruthy();
    expect(named.getByText(earningIntro)).toBeTruthy();
    expect(named.getByText(emptyEarningTitle)).toBeTruthy();
    expect(named.getByText(emptyEarningBody)).toBeTruthy();

    fireEvent.press(named.getByLabelText(tabLabel(accountTab, 4)));
    expect(await named.findByRole('header', { name: accountTab })).toBeTruthy();
    expect(named.getByText('Imran Pasha')).toBeTruthy();
    expect(named.getByText(accountIntro)).toBeTruthy();

    fireEvent.press(named.getByLabelText(tabLabel(homeTab, 1)));
    expect(await named.findByText('Hi, Imran')).toBeTruthy();
    fireEvent.press(named.getByLabelText(tabLabel(homeTab, 1)));
    expect(named.getByText(offlineMeta)).toBeTruthy();

    const unnamed = renderScreen(<DashboardScreen />, flush);
    expect(unnamed.getByText('Hi')).toBeTruthy();
    fireEvent.press(unnamed.getByLabelText(tabLabel(accountTab, 4)));
    expect(await unnamed.findByText(accountFallback)).toBeTruthy();
  });

  it('opens Orders when a delivery push arrives', async () => {
    resetOrderRefresh();
    const view = renderScreen(<DashboardScreen name="Imran Pasha" />);
    await act(async () => {
      publishOrderRefresh();
    });
    expect(await view.findByRole('header', { name: ordersTab })).toBeTruthy();
    await act(async () => {
      publishOrderRefresh();
    });
    expect(view.getByText(newDeliveryReady)).toBeTruthy();
    await act(async () => {
      publishOfferHint({
        type: 'order_available',
        distanceMeters: '500',
        durationSeconds: '120',
      });
    });
    expect(view.getByText(`${newDeliveryReady} ${offerDistance(500, 120)}`)).toBeTruthy();
    await act(async () => {
      publishOfferHint({ type: 'order_available', distanceMeters: '10' });
    });
    expect(view.getByText(newDeliveryReady)).toBeTruthy();
    await act(async () => {
      publishRideOffer({
        orderId: 'order-1',
        distanceMeters: 800,
        durationSeconds: 90,
        expiresAt: 'soon',
      });
    });
    expect(view.getByText(rideOfferTitle)).toBeTruthy();
    resetRideOffers();
    resetOrderRefresh();
  });
});
