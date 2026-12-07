import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

jest.mock('../../api/support.api', () => ({
  createSupportApi: () => ({
    list: jest.fn(async () => ({
      cases: [
        {
          id: 'case-1',
          ticketNumber: 'TKT-1',
          subject: 'Cannot see the drop',
          category: 'Live chat',
          status: 'waiting',
          assigneeName: null,
          createdAt: '2026-12-06T10:00:00.000Z',
          resolvedAt: null,
          messages: [],
        },
      ],
      page: 1,
      size: 25,
      total: 1,
    })),
    read: jest.fn(async () => ({
      id: 'case-1',
      ticketNumber: 'TKT-1',
      subject: 'Cannot see the drop',
      category: 'Live chat',
      status: 'waiting',
      assigneeName: 'Nia',
      createdAt: '2026-12-06T10:00:00.000Z',
      resolvedAt: null,
      messages: [],
    })),
    create: jest.fn(),
    send: jest.fn(),
    resolve: jest.fn(),
  }),
}));

jest.mock('../../api/orders.api', () => {
  const actual = jest.requireActual(
    '../../api/orders.api',
  ) as typeof import('../../api/orders.api');
  return {
    ...actual,
    createRiderOrdersApi: jest.fn(() => ({
      active: jest.fn(async () => null),
      read: jest.fn(async () => null),
      arrive: jest.fn(async () => null),
      onTheWay: jest.fn(async () => null),
      arriveCustomer: jest.fn(async () => null),
      verifyOtp: jest.fn(async () => undefined),
      collect: jest.fn(async () => ({ status: 'PAID' as const, qrcode: null })),
      deliver: jest.fn(async () => null),
      parcelPhoto: jest.fn(async () => undefined),
    })),
  };
});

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
  rideOfferEarnLabel,
  goOnlineLabel,
  homeGreeting,
  homeTab,
  offlineMeta,
  ordersIntro,
  ordersTab,
  riderInitials,
  riderTabCount,
  orderTrackingBack,
  contactSupport,
  helpBack,
  helpTitle,
  issuesTitle,
  orderTrackingHelp,
} from '../../utils/copy';
import { createRiderOrdersApi } from '../../api/orders.api';
import type { ActiveRide } from '../../api/orders.api';
import { activeOrderLabel } from '../../components/ActiveOrderCard/ActiveOrderCard';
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
        earnRupees: 35,
        distanceMeters: 800,
        durationSeconds: 90,
        tripMeters: 3700,
        tripDurationSeconds: 900,
        pickupCount: 1,
        pharmacyName: 'CityCare Chemists',
        pharmacyArea: 'Bengaluru',
        dropArea: 'HSR Sector 4',
        requiresPrescription: true,
        expiresAt: 'soon',
        pharmacyLatitude: 12.97,
        pharmacyLongitude: 77.62,
        dropLatitude: 28.4595,
        dropLongitude: 77.0266,
        cashOnDelivery: false,
      });
    });
    expect(view.getByText(rideOfferEarnLabel)).toBeTruthy();
    resetRideOffers();
    resetOrderRefresh();
  });

  it('opens order tracking from the active order card', async () => {
    const ride: ActiveRide = {
      orderId: '00000000-0000-4000-8000-0000000000ab',
      status: 'RIDER_ASSIGNED',
      pharmacyName: 'CityCare Chemists',
      dropArea: 'HSR',
    };
    jest.mocked(createRiderOrdersApi).mockReturnValue({
      active: jest.fn(async () => ride),
      read: jest.fn(async () => ({
        orderId: ride.orderId,
        status: 'RIDER_ASSIGNED',
        deliveryType: 'INSTANT',
        paymentMethod: 'UPI',
        payable: '120.00',
        itemCount: 1,
        parcelCount: 1,
        requiresPrescription: false,
        pharmacy: {
          name: ride.pharmacyName,
          phone: null,
          address: '',
          latitude: null,
          longitude: null,
        },
        drop: {
          name: '',
          phone: null,
          address: '',
          landmark: null,
          note: null,
          latitude: null,
          longitude: null,
        },
      })),
      arrive: jest.fn(async () => {
        throw new Error('unused');
      }),
      onTheWay: jest.fn(async () => {
        throw new Error('unused');
      }),
      arriveCustomer: jest.fn(async () => {
        throw new Error('unused');
      }),
      verifyOtp: jest.fn(async () => undefined),
      collect: jest.fn(async () => ({ status: 'PAID' as const, qrcode: null })),
      deliver: jest.fn(async () => {
        throw new Error('unused');
      }),
      parcelPhoto: jest.fn(async () => undefined),
    });
    const view = renderScreen(<DashboardScreen name="Imran Pasha" token="token" />);
    fireEvent.press(await view.findByLabelText(activeOrderLabel(ride.pharmacyName)));
    expect(await view.findByRole('header', { name: 'Go to pharmacy' })).toBeTruthy();
    expect(view.getByText(ride.pharmacyName)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingHelp));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(contactSupport));
    expect(view.getByText(issuesTitle)).toBeTruthy();
    fireEvent.press(await view.findByLabelText('Cannot see the drop, TKT-1'));
    expect(await view.findByText('Picked up by Nia')).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(view.getByText(issuesTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(view.getByText(helpTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    fireEvent.press(view.getByLabelText(orderTrackingBack));
    expect(await view.findByText('Hi, Imran')).toBeTruthy();
  });
});
