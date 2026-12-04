import type { ReactNode } from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  dashboardBody,
  dashboardGreeting,
  dashboardTitle,
  emptyOrdersBody,
  emptyOrdersTitle,
} from '../../utils/copy';
import { DashboardScreen } from './DashboardScreen';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen(ui: ReactNode) {
  return render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
}

describe('DashboardScreen', () => {
  it('greets an approved rider and shows an empty order list', () => {
    expect(dashboardGreeting(null)).toBe('You are cleared to deliver.');
    expect(dashboardGreeting('  ')).toBe('You are cleared to deliver.');
    expect(dashboardGreeting(' Imran Pasha ')).toBe('Imran Pasha, you are cleared to deliver.');

    const named = renderScreen(<DashboardScreen name="Imran Pasha" />);
    expect(named.getByRole('header', { name: dashboardTitle })).toBeTruthy();
    expect(named.getByText('Imran Pasha, you are cleared to deliver.')).toBeTruthy();
    expect(named.getByText(dashboardBody)).toBeTruthy();
    expect(named.getByText(emptyOrdersTitle)).toBeTruthy();
    expect(named.getByText(emptyOrdersBody)).toBeTruthy();

    const unnamed = renderScreen(<DashboardScreen />);
    expect(unnamed.getByText('You are cleared to deliver.')).toBeTruthy();
  });
});
