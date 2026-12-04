import type { ReactNode } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  accountFallback,
  accountIntro,
  accountName,
  accountTab,
  dashboardBody,
  dashboardGreeting,
  dashboardTitle,
  earningIntro,
  earningTab,
  emptyEarningBody,
  emptyEarningTitle,
  emptyOrdersBody,
  emptyOrdersTitle,
  homeCardTitle,
  homeTab,
  ordersIntro,
  ordersTab,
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
    expect(dashboardGreeting(null)).toBe('You are cleared to deliver.');
    expect(dashboardGreeting('  ')).toBe('You are cleared to deliver.');
    expect(dashboardGreeting(' Imran Pasha ')).toBe('Imran Pasha, you are cleared to deliver.');
    expect(accountName(null)).toBe(accountFallback);
    expect(accountName('  ')).toBe(accountFallback);
    expect(accountName(' Imran Pasha ')).toBe('Imran Pasha');

    const named = renderScreen(<DashboardScreen name="Imran Pasha" />);
    expect(named.getByRole('header', { name: dashboardTitle })).toBeTruthy();
    expect(named.getByText('Imran Pasha, you are cleared to deliver.')).toBeTruthy();
    expect(named.getByText(homeCardTitle)).toBeTruthy();
    expect(named.getByText(dashboardBody)).toBeTruthy();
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
    expect(await named.findByText('Imran Pasha, you are cleared to deliver.')).toBeTruthy();
    fireEvent.press(named.getByLabelText(tabLabel(homeTab, 1)));
    expect(named.getByText(homeCardTitle)).toBeTruthy();

    const unnamed = renderScreen(<DashboardScreen />, flush);
    expect(unnamed.getByText('You are cleared to deliver.')).toBeTruthy();
    fireEvent.press(unnamed.getByLabelText(tabLabel(accountTab, 4)));
    expect(await unnamed.findByText(accountFallback)).toBeTruthy();
  });
});
