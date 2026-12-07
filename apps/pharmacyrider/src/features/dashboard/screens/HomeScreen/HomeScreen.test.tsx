import type { ReactNode } from 'react';
import { AccessibilityInfo, Alert, Linking, Platform } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '../../../../services/api/problem';
import {
  startDutyBackground,
  stopDutyBackground,
  subscribeDutyOffline,
} from '../../../../services/duty/background';
import { readCurrentPin, readRiderFix } from '../../../../services/location/current-pin';
import { runLocationPings } from '../../../../services/location/pings';
import { publishActiveRide } from '../../active-ride';
import type { ActiveRide, RiderOrdersApi } from '../../api/orders.api';
import { activeOrderLabel } from '../../components/ActiveOrderCard/ActiveOrderCard';
import { runRideOfferPoll } from '../../../../services/ride-offer/poll';
import type { RideOfferApi } from '../../../../services/ride-offer/api';
import { readPlaceLine } from '../../../../services/location/place';
import { createDutySinceStore, type DutySinceStore } from '../../../../services/storage/duty-since';
import type { KeyValue } from '../../../../services/storage/session-store';
import type { PresenceApi } from '../../api/presence.api';
import { RiderNameProvider } from '../../rider-name';
import {
  findingOrdersMeta,
  goOfflineLabel,
  goOnlineLabel,
  homeGreeting,
  locationPending,
  locationUnavailable,
  notificationsLabel,
  offlineMeta,
  offlineTitle,
  onlineFor,
  onlineTitle,
  riderInitials,
  rideInProgressAlert,
  rideOfferDrop,
  searchingTitle,
  sosLabel,
} from '../../utils/copy';
import { dutyFace, HomeScreen, pressedFace } from './HomeScreen';
import { homeStyles } from './HomeScreen.styles';
import {
  homeMapCenter,
  mapProvider,
  OrderSearchMap,
  orderSearchMapTestId,
  searchRegion,
} from './OrderSearchMap';
import { PowerMark } from './PowerMark';

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
  readRiderFix: jest.fn(async () => null),
}));

jest.mock('../../../../services/duty/background', () => ({
  startDutyBackground: jest.fn(async () => false),
  stopDutyBackground: jest.fn(async () => undefined),
  subscribeDutyOffline: jest.fn(() => () => undefined),
}));

jest.mock('../../../../services/location/pings', () => ({
  runLocationPings: jest.fn(async () => undefined),
  interruptibleSleep: jest.fn(async () => undefined),
}));

jest.mock('../../../../services/ride-offer/poll', () => ({
  runRideOfferPoll: jest.fn(async () => undefined),
}));

jest.mock('../../../../services/location/place', () => ({
  readPlaceLine: jest.fn(async () => null),
}));

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const pin = { latitude: 12.91, longitude: 77.61 };

const activeRide: ActiveRide = {
  orderId: 'order-1',
  status: 'RIDER_ASSIGNED',
  pharmacyName: 'CityCare Chemists',
  dropArea: 'HSR',
};

function activeOnly(active: RiderOrdersApi['active']): RiderOrdersApi {
  return { active } as RiderOrdersApi;
}

function renderHome(
  name: string | null,
  online: boolean,
  presence: PresenceApi,
  token = 'token',
  dutySince: DutySinceStore = memoryClock(),
  locations?: { post: (token: string, body: unknown) => Promise<number> },
  rideOffers?: RideOfferApi,
  orders: RiderOrdersApi = activeOnly(async () => null),
  onOpenOrder?: (orderId: string) => void,
  emergencyPhone: string | null = null,
) {
  const ui: ReactNode = (
    <RiderNameProvider name={name}>
      <HomeScreen
        online={online}
        token={token}
        presence={presence}
        dutySince={dutySince}
        locations={locations}
        rideOffers={rideOffers}
        orders={orders}
        onOpenOrder={onOpenOrder}
        emergencyPhone={emergencyPhone}
      />
    </RiderNameProvider>
  );
  return render(<SafeAreaProvider initialMetrics={tall}>{ui}</SafeAreaProvider>);
}

function presenceApi(online: boolean, onlineSince: number | null = null): PresenceApi {
  return { setOnline: jest.fn(async () => ({ online, onlineSince })) };
}

function memoryClock(saved?: string): DutySinceStore {
  const items = new Map<string, string>();
  if (saved) items.set('medmate.rider.dutySince', saved);
  const kv: KeyValue = {
    async getItem(key) {
      return items.get(key) ?? null;
    },
    async setItem(key, value) {
      items.set(key, value);
    },
    async deleteItem(key) {
      items.delete(key);
    },
  };
  return createDutySinceStore(kv);
}

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.mocked(readCurrentPin).mockReset();
    jest.mocked(readCurrentPin).mockResolvedValue(null);
    jest.mocked(readPlaceLine).mockReset();
    jest.mocked(readPlaceLine).mockResolvedValue(null);
    jest.mocked(runLocationPings).mockReset();
    jest.mocked(runLocationPings).mockImplementation(async () => undefined);
    jest.mocked(runRideOfferPoll).mockReset();
    jest.mocked(runRideOfferPoll).mockImplementation(async () => undefined);
    jest.mocked(startDutyBackground).mockReset();
    jest.mocked(startDutyBackground).mockResolvedValue(false);
    jest.mocked(stopDutyBackground).mockReset();
    jest.mocked(stopDutyBackground).mockResolvedValue(undefined);
    jest.mocked(subscribeDutyOffline).mockReset();
    jest.mocked(subscribeDutyOffline).mockImplementation(() => () => undefined);
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the greeting and centres the map on the rider while online', async () => {
    expect(homeGreeting(null)).toBe('Hi');
    expect(homeGreeting('  ')).toBe('Hi');
    expect(homeGreeting(' Imran Pasha ')).toBe('Hi, Imran');
    expect(homeGreeting('Imran')).toBe('Hi, Imran');
    expect(riderInitials(null)).toBe('R');
    expect(riderInitials('  ')).toBe('R');
    expect(riderInitials(' Imran ')).toBe('IM');
    expect(riderInitials(' Imran Pasha ')).toBe('IP');
    expect(riderInitials('Imran Ali Pasha')).toBe('IP');
    expect(pressedFace(homeStyles.bell, false)).toEqual([homeStyles.bell, { opacity: 1 }]);
    expect(pressedFace(homeStyles.sos, true)).toEqual([homeStyles.sos, { opacity: 0.72 }]);
    expect(dutyFace(false, false)).toEqual([homeStyles.offlineButton, { opacity: 1 }]);
    expect(dutyFace(false, true)).toEqual([homeStyles.offlineButton, { opacity: 0.72 }]);
    expect(dutyFace(true, false)).toEqual([homeStyles.onlineButton, { opacity: 1 }]);
    expect(dutyFace(true, true)).toEqual([homeStyles.onlineButton, { opacity: 0.72 }]);
    expect(mapProvider('android')).toBe('google');
    expect(mapProvider('ios')).toBeUndefined();
    expect(render(<PowerMark color="#112233" />).toJSON()).toBeTruthy();
    const platform = Platform as { OS: string };
    const previous = platform.OS;
    platform.OS = 'android';
    expect(
      render(
        <SafeAreaProvider initialMetrics={tall}>
          <OrderSearchMap center={pin} />
        </SafeAreaProvider>,
      ).getByTestId(orderSearchMapTestId, { includeHiddenElements: true }),
    ).toBeTruthy();
    platform.OS = previous;
    expect(searchRegion(homeMapCenter).latitudeDelta).toBe(searchRegion(pin).latitudeDelta);

    let resolvePin: (value: typeof pin | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePin = resolve;
        }),
    );
    jest.mocked(readPlaceLine).mockResolvedValue('4th Block, Jayanagar, Bengaluru');
    const api = presenceApi(false);
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const view = renderHome(
      'Imran Pasha',
      true,
      api,
      'token',
      memoryClock(),
      undefined,
      undefined,
      activeOnly(async () => null),
      undefined,
      '+919845012345',
    );
    expect(view.getByRole('header', { name: 'Hi, Imran' })).toBeTruthy();
    expect(view.getByText('IP')).toBeTruthy();
    expect(view.getByText(locationPending)).toBeTruthy();
    expect(view.getByText(onlineTitle)).toBeTruthy();
    expect(view.getByText(findingOrdersMeta)).toBeTruthy();
    expect(view.getByText(goOfflineLabel)).toBeTruthy();
    expect(view.getByText(searchingTitle)).toBeTruthy();
    expect(view.queryByText('Busy now: Jayanagar 4th Block')).toBeNull();
    const hidden = { includeHiddenElements: true };
    expect(view.getByTestId(orderSearchMapTestId, hidden).props.accessibilityLabel).toBe(
      `${homeMapCenter.latitude},${homeMapCenter.longitude}`,
    );

    await act(async () => {
      resolvePin(pin);
    });
    expect(view.getByText('4th Block, Jayanagar, Bengaluru')).toBeTruthy();
    expect(view.getByTestId(orderSearchMapTestId, hidden).props.accessibilityLabel).toBe(
      `${pin.latitude},${pin.longitude}`,
    );

    fireEvent(view.getByLabelText(notificationsLabel), 'pressIn');
    fireEvent.press(view.getByLabelText(notificationsLabel));
    fireEvent(view.getByLabelText(notificationsLabel), 'pressOut');
    fireEvent(view.getByLabelText(sosLabel), 'pressIn');
    fireEvent.press(view.getByLabelText(sosLabel));
    fireEvent(view.getByLabelText(sosLabel), 'pressOut');
    await act(async () => undefined);
    expect(openURL).toHaveBeenCalledWith('tel:%2B919845012345');
    openURL.mockRestore();
    fireEvent(view.getByLabelText(goOfflineLabel), 'pressIn');
    await act(async () => {
      fireEvent.press(view.getByLabelText(goOfflineLabel));
    });

    expect(api.setOnline).toHaveBeenCalledWith('token', false);
    expect(view.getByText(offlineTitle)).toBeTruthy();
    expect(view.getByText(offlineMeta)).toBeTruthy();
    fireEvent(view.getByLabelText(goOnlineLabel), 'pressIn');
    fireEvent(view.getByLabelText(goOnlineLabel), 'pressOut');
    expect(view.queryByText(searchingTitle)).toBeNull();
    expect(view.queryByTestId(orderSearchMapTestId, { includeHiddenElements: true })).toBeNull();
  });

  it('stays on duty and alerts when a ride is in progress', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const api = presenceApi(false);
    const view = renderHome(
      'Imran',
      true,
      api,
      'token',
      memoryClock(),
      undefined,
      undefined,
      activeOnly(async () => activeRide),
    );
    expect(await view.findByLabelText(activeOrderLabel(activeRide.pharmacyName))).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(goOfflineLabel));
    });
    expect(api.setOnline).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(rideInProgressAlert);
    expect(view.getByText(onlineTitle)).toBeTruthy();

    const refused: PresenceApi = {
      setOnline: jest.fn(async () => {
        throw new ApiError(409, 'Conflict', rideInProgressAlert);
      }),
    };
    const late = renderHome('Asha', true, refused);
    await act(async () => {
      fireEvent.press(late.getByLabelText(goOfflineLabel));
    });
    expect(refused.setOnline).toHaveBeenCalledWith('token', false);
    expect(alert).toHaveBeenCalledWith(rideInProgressAlert);
    expect(late.queryByText(rideInProgressAlert)).toBeNull();
    expect(late.getByText(onlineTitle)).toBeTruthy();
    alert.mockRestore();
  });

  it('stays online when the server refuses the change', async () => {
    const api: PresenceApi = {
      setOnline: jest.fn(async () => {
        throw new ApiError(409, 'Conflict', 'Rider is not approved');
      }),
    };
    const view = renderHome('Imran', true, api);
    await act(async () => {
      fireEvent.press(view.getByLabelText(goOfflineLabel));
    });
    expect(view.getByText('Rider is not approved')).toBeTruthy();
    expect(view.getByText(findingOrdersMeta)).toBeTruthy();
  });

  it('keeps the South Bengaluru centre when location is missing and skips a late fix', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const view = renderHome(null, true, presenceApi(true));
    expect(view.getByRole('header', { name: 'Hi' })).toBeTruthy();
    expect(view.getByText('R')).toBeTruthy();
    await act(async () => {
      await Promise.resolve();
    });
    expect(view.getByText(locationUnavailable)).toBeTruthy();
    jest.mocked(readCurrentPin).mockResolvedValue(pin);
    const missingPlace = renderHome('Asha', false, presenceApi(false));
    expect(await missingPlace.findByText(locationUnavailable)).toBeTruthy();
    jest.mocked(readCurrentPin).mockResolvedValue(null);
    expect(
      view.getByTestId(orderSearchMapTestId, { includeHiddenElements: true }).props
        .accessibilityLabel,
    ).toBe(`${homeMapCenter.latitude},${homeMapCenter.longitude}`);

    const bare = render(
      <SafeAreaProvider initialMetrics={tall}>
        <RiderNameProvider name={null}>
          <HomeScreen />
        </RiderNameProvider>
      </SafeAreaProvider>,
    );
    expect(bare.getByText(offlineTitle)).toBeTruthy();
    expect(bare.getByText(offlineMeta)).toBeTruthy();
    expect(bare.queryByTestId(orderSearchMapTestId, { includeHiddenElements: true })).toBeNull();

    let resolvePin: (pin: { latitude: number; longitude: number } | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePin = resolve;
        }),
    );
    view.unmount();
    const late = renderHome('Asha', true, presenceApi(true));
    late.unmount();
    await act(async () => {
      resolvePin(pin);
    });
  });

  it('disables the duty control while the request is in flight', async () => {
    let resolveDuty: (value: { online: boolean; onlineSince: number | null }) => void = () =>
      undefined;
    const api: PresenceApi = {
      setOnline: jest.fn(
        () =>
          new Promise((resolve) => {
            resolveDuty = resolve;
          }),
      ),
    };
    const view = renderHome('Imran', false, api);
    fireEvent.press(view.getByLabelText(goOnlineLabel));
    expect(view.getByLabelText(goOnlineLabel).props.accessibilityState).toEqual({ disabled: true });
    await act(async () => {
      resolveDuty({ online: true, onlineSince: null });
    });
    expect(view.getByText(onlineFor(0))).toBeTruthy();
    expect(view.getByText(searchingTitle)).toBeTruthy();
  });

  it('counts from the server instant, keeps a saved one, and still shows duty if the clock cannot be stored', async () => {
    const started = Date.now() - 125 * 60_000;
    const clock = memoryClock(new Date(started).toISOString());
    const saved = renderHome('Imran', true, presenceApi(true), 'token', clock);
    expect(await saved.findByText(onlineFor(125 * 60_000))).toBeTruthy();

    const server = presenceApi(true, started);
    const view = renderHome('Imran', false, server);
    await act(async () => {
      fireEvent.press(view.getByLabelText(goOnlineLabel));
    });
    expect(view.getByText(onlineFor(125 * 60_000))).toBeTruthy();
    expect(server.setOnline).toHaveBeenCalledWith('token', true);

    const broken: DutySinceStore = {
      read: jest.fn(async () => {
        throw new Error('store');
      }),
      write: jest.fn(async () => {
        throw new Error('store');
      }),
      clear: jest.fn(async () => {
        throw new Error('store');
      }),
    };
    const offline = renderHome('Asha', false, presenceApi(true), 'token', broken);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.press(offline.getByLabelText(goOnlineLabel));
    });
    expect(offline.getByText(onlineTitle)).toBeTruthy();
    expect(offline.getByText(onlineFor(0))).toBeTruthy();

    const online = renderHome('Asha', true, presenceApi(false), 'token', broken);
    await act(async () => {
      await Promise.resolve();
    });
    expect(online.getByText(findingOrdersMeta)).toBeTruthy();
    await act(async () => {
      fireEvent.press(online.getByLabelText(goOfflineLabel));
    });
    expect(online.getByText(offlineTitle)).toBeTruthy();
  });

  it('ignores a place and a duty change that arrive after the screen is gone', async () => {
    let resolvePlace: (line: string | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockResolvedValue(pin);
    jest.mocked(readPlaceLine).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePlace = resolve;
        }),
    );
    const placed = renderHome('Imran', true, presenceApi(true));
    await act(async () => {
      await Promise.resolve();
    });
    placed.unmount();
    await act(async () => {
      resolvePlace('Jayanagar');
    });

    let resolveDuty: (value: { online: boolean; onlineSince: number | null }) => void = () =>
      undefined;
    const api: PresenceApi = {
      setOnline: jest.fn(
        () =>
          new Promise((resolve) => {
            resolveDuty = resolve;
          }),
      ),
    };
    const view = renderHome('Imran', false, api);
    fireEvent.press(view.getByLabelText(goOnlineLabel));
    view.unmount();
    await act(async () => {
      resolveDuty({ online: true, onlineSince: null });
    });

    let rejectDuty: (reason?: unknown) => void = () => undefined;
    const refused: PresenceApi = {
      setOnline: jest.fn(
        () =>
          new Promise((_resolve, reject) => {
            rejectDuty = reject;
          }),
      ),
    };
    const failing = renderHome('Imran', true, refused);
    fireEvent.press(failing.getByLabelText(goOfflineLabel));
    failing.unmount();
    await act(async () => {
      rejectDuty(new ApiError(409, 'Conflict', 'Rider is not approved'));
    });
  });

  it('posts a fix while online and drops duty when the server says to go online again', async () => {
    jest.mocked(readRiderFix).mockResolvedValue({ latitude: 12.9, longitude: 77.6 });
    const locations = { post: jest.fn(async () => 10) };
    const rideOffers: RideOfferApi = {
      poll: jest.fn(async () => ({ pollAfterSeconds: 10, offer: null })),
      approve: jest.fn(async () => undefined),
      deny: jest.fn(async () => ({ pollAfterSeconds: 10, offer: null })),
    };
    const clock = memoryClock();
    let notify: (() => void) | undefined;
    let announce: (() => void) | undefined;
    jest.mocked(runLocationPings).mockImplementation(async (input) => {
      await input.read();
      await input.post({ latitude: 12.9, longitude: 77.6 });
      await input.sleep(10);
      notify = () => input.onOffline();
    });
    jest.mocked(runRideOfferPoll).mockImplementation(async (input) => {
      await input.poll();
      await input.sleep(10);
      input.onOffer(null);
      announce = () => input.onOffer(null);
    });
    const view = renderHome(
      'Imran',
      true,
      presenceApi(true),
      'token',
      clock,
      locations,
      rideOffers,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(locations.post).toHaveBeenCalled();
    await act(async () => {
      notify?.();
    });
    expect(view.getByText(offlineTitle)).toBeTruthy();

    const broken: DutySinceStore = {
      read: jest.fn(async () => null),
      write: jest.fn(async () => undefined),
      clear: jest.fn(async () => {
        throw new Error('store');
      }),
    };
    const again = renderHome(
      'Imran',
      true,
      presenceApi(true),
      'token',
      broken,
      locations,
      rideOffers,
    );
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      notify?.();
    });
    expect(again.getByText(offlineTitle)).toBeTruthy();
    again.unmount();
    notify?.();
    announce?.();
  });

  it('lets the background session own pings and drops duty when that session ends', async () => {
    let offline = (): void => undefined;
    jest.mocked(subscribeDutyOffline).mockImplementation((listener) => {
      offline = listener;
      return () => undefined;
    });
    jest.mocked(startDutyBackground).mockResolvedValue(true);
    const view = renderHome('Imran', true, presenceApi(true));
    await act(async () => {
      await Promise.resolve();
    });
    expect(runLocationPings).not.toHaveBeenCalled();
    expect(startDutyBackground).toHaveBeenCalledWith('token');
    await act(async () => {
      offline();
    });
    expect(view.getByText(offlineTitle)).toBeTruthy();

    const broken: DutySinceStore = {
      read: jest.fn(async () => null),
      write: jest.fn(async () => undefined),
      clear: jest.fn(async () => {
        throw new Error('store');
      }),
    };
    const again = renderHome('Imran', true, presenceApi(true), 'token', broken);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      offline();
    });
    expect(again.getByText(offlineTitle)).toBeTruthy();
    again.unmount();
    offline();
  });

  it('keeps the in-app loops when background location does not start', async () => {
    let resolveStart: (started: boolean) => void = () => undefined;
    jest.mocked(startDutyBackground).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStart = resolve;
        }),
    );
    const view = renderHome('Asha', true, presenceApi(true));
    view.unmount();
    await act(async () => {
      resolveStart(false);
    });
    expect(runLocationPings).not.toHaveBeenCalled();
    expect(stopDutyBackground).toHaveBeenCalled();
  });

  it('shows the active order on home and opens it', async () => {
    const open = jest.fn();
    const orders = activeOnly(jest.fn(async () => null));
    const view = renderHome(
      'Imran',
      true,
      presenceApi(true),
      'token',
      memoryClock(),
      undefined,
      undefined,
      orders,
      open,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(view.queryByLabelText(activeOrderLabel(activeRide.pharmacyName))).toBeNull();
    jest.mocked(orders.active).mockResolvedValue(activeRide);
    await act(async () => {
      publishActiveRide();
    });
    const card = await view.findByLabelText(activeOrderLabel(activeRide.pharmacyName));
    expect(view.queryByText(searchingTitle)).toBeNull();
    expect(view.getByText(rideOfferDrop('HSR'))).toBeTruthy();
    fireEvent.press(card);
    expect(open).toHaveBeenCalledWith('order-1');

    const offline = renderHome(
      'Imran',
      false,
      presenceApi(false),
      'token',
      memoryClock(),
      undefined,
      undefined,
      activeOnly(async () => activeRide),
    );
    expect(await offline.findByLabelText(activeOrderLabel(activeRide.pharmacyName))).toBeTruthy();
    expect(offline.queryByText(searchingTitle)).toBeNull();
    fireEvent.press(offline.getByLabelText(activeOrderLabel(activeRide.pharmacyName)));
    await act(async () => {
      offline.rerender(
        <SafeAreaProvider initialMetrics={tall}>
          <RiderNameProvider name="Imran">
            <HomeScreen online={false} token="" orders={activeOnly(async () => activeRide)} />
          </RiderNameProvider>
        </SafeAreaProvider>,
      );
    });
    expect(offline.queryByLabelText(activeOrderLabel(activeRide.pharmacyName))).toBeNull();
  });

  it('hides the card when orders fail and ignores a list that arrives after close', async () => {
    const failed = renderHome(
      'Imran',
      false,
      presenceApi(false),
      'token',
      memoryClock(),
      undefined,
      undefined,
      activeOnly(async () => {
        throw new Error('offline');
      }),
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(failed.queryByLabelText(activeOrderLabel(activeRide.pharmacyName))).toBeNull();

    let resolveRide: (ride: ActiveRide | null) => void = () => undefined;
    const late = renderHome(
      'Imran',
      true,
      presenceApi(true),
      'token',
      memoryClock(),
      undefined,
      undefined,
      activeOnly(
        () =>
          new Promise((resolve) => {
            resolveRide = resolve;
          }),
      ),
    );
    late.unmount();
    await act(async () => {
      resolveRide(activeRide);
    });
  });
});
