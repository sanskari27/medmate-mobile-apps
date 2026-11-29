import { Platform } from 'react-native';

jest.mock('expo-modules-core', () => {
  const actual = jest.requireActual('expo-modules-core') as typeof import('expo-modules-core');
  const mockLegacyAddListener = jest.fn(() => ({ remove: jest.fn() }));
  (
    globalThis as unknown as { mockLegacyAddListener?: typeof mockLegacyAddListener }
  ).mockLegacyAddListener = mockLegacyAddListener;
  return {
    ...actual,
    LegacyEventEmitter: jest.fn().mockImplementation(() => ({
      addListener: mockLegacyAddListener,
    })),
  };
});

function legacyAddListenerMock() {
  return (globalThis as unknown as { mockLegacyAddListener: jest.Mock }).mockLegacyAddListener;
}

import {
  cancelDoseAlarms,
  createDoseAlarmService,
  doseAlarmOpenedApp,
  ensureDoseAlarmsReady,
  isDoseAlarmId,
  listenDoseAlarmTap,
  replaceDoseAlarms,
  resetDoseAlarmRuntime,
  setDoseAlarmModuleReader,
} from './dose-alarms';

type ExpoRuntime = { expo?: { modules?: Record<string, object> } };

function runtime(): ExpoRuntime {
  return globalThis as ExpoRuntime;
}

describe('dose alarm service', () => {
  const scheduled: { identifier: string }[] = [];
  const scheduleNotificationAsync = jest.fn(
    async (identifier: string, _content?: unknown, _trigger?: { channelId?: string }) => {
      scheduled.push({ identifier });
      return identifier;
    },
  );
  const cancelScheduledNotificationAsync = jest.fn(async (identifier: string) => {
    const index = scheduled.findIndex((item) => item.identifier === identifier);
    if (index >= 0) scheduled.splice(index, 1);
  });
  const getAllScheduledNotificationsAsync = jest.fn(async () => [...scheduled]);
  const getPermissionsAsync = jest.fn(async () => ({ status: 'undetermined', canAskAgain: true }));
  const requestPermissionsAsync = jest.fn(async () => ({ status: 'granted', canAskAgain: true }));
  const setNotificationChannelAsync = jest.fn(async () => undefined);
  const handleNotificationAsync = jest.fn(async () => undefined);
  const getLastNotificationResponse = jest.fn(() => null as unknown);
  const handlerListeners: Record<string, (event: unknown) => void> = {};
  const emitterListeners: Record<string, (event: unknown) => void> = {};
  let previous: Record<string, object> | undefined;

  function install(modules: Record<string, object>) {
    runtime().expo = { ...runtime().expo, modules };
  }

  function fullModules(): Record<string, object> {
    return {
      ExpoNotificationPermissionsModule: {
        getPermissionsAsync,
        requestPermissionsAsync,
      },
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
        cancelScheduledNotificationAsync,
        getAllScheduledNotificationsAsync,
      },
      ExpoNotificationChannelManager: {
        setNotificationChannelAsync,
      },
      ExpoNotificationsHandlerModule: {
        handleNotificationAsync,
        addListener: (event: string, listener: (payload: unknown) => void) => {
          handlerListeners[event] = listener;
          return { remove() {} };
        },
        removeListeners: jest.fn(),
      },
      ExpoNotificationsEmitter: {
        getLastNotificationResponse,
        addListener: (event: string, listener: (payload: unknown) => void) => {
          emitterListeners[event] = listener;
          return { remove() {} };
        },
        removeListeners: jest.fn(),
      },
    };
  }

  beforeEach(() => {
    scheduled.length = 0;
    Object.keys(handlerListeners).forEach((key) => delete handlerListeners[key]);
    Object.keys(emitterListeners).forEach((key) => delete emitterListeners[key]);
    scheduleNotificationAsync.mockReset();
    cancelScheduledNotificationAsync.mockReset();
    getAllScheduledNotificationsAsync.mockReset();
    getPermissionsAsync.mockReset();
    requestPermissionsAsync.mockReset();
    setNotificationChannelAsync.mockReset();
    handleNotificationAsync.mockReset();
    getLastNotificationResponse.mockReset();
    getPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    requestPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
    getLastNotificationResponse.mockReturnValue(null);
    scheduleNotificationAsync.mockImplementation(async (identifier: string) => {
      scheduled.push({ identifier });
      return identifier;
    });
    cancelScheduledNotificationAsync.mockImplementation(async (identifier: string) => {
      const index = scheduled.findIndex((item) => item.identifier === identifier);
      if (index >= 0) scheduled.splice(index, 1);
    });
    getAllScheduledNotificationsAsync.mockImplementation(async () => [...scheduled]);
    setNotificationChannelAsync.mockResolvedValue(undefined);
    resetDoseAlarmRuntime();
    previous = runtime().expo?.modules;
    install(fullModules());
  });

  afterEach(() => {
    setDoseAlarmModuleReader(null);
    resetDoseAlarmRuntime();
    runtime().expo = { ...runtime().expo, modules: previous };
    jest.restoreAllMocks();
  });

  it('asks for permission, replaces dose alarms, and cancels only those ids', async () => {
    expect(isDoseAlarmId('medmate-dose:med:w0:08:00')).toBe(true);
    expect(isDoseAlarmId('other')).toBe(false);
    await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    expect(requestPermissionsAsync).toHaveBeenCalled();
    handlerListeners.onHandleNotification?.({ id: 'n1' });
    handlerListeners.onHandleNotification?.({ id: 1 });
    handlerListeners.onHandleNotification?.(null);
    expect(handleNotificationAsync).toHaveBeenCalledWith('n1', expect.any(Object));

    scheduled.push({ identifier: 'other' }, { identifier: 'medmate-dose:old' });
    await replaceDoseAlarms([
      {
        id: 'medmate-dose:med:w0:08:00',
        title: 'Telma',
        body: '1 tablet · After food · 8:00 am',
        trigger: { kind: 'weekly', weekday: 2, hour: 8, minute: 0 },
      },
      {
        id: 'medmate-dose:med:2026-12-01:20:00',
        title: 'Telma',
        body: '1 tablet · After food · 8:00 pm',
        trigger: { kind: 'date', at: new Date('2026-12-01T14:30:00.000Z') },
      },
    ]);
    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('medmate-dose:old');
    expect(scheduleNotificationAsync).toHaveBeenCalledTimes(2);

    scheduleNotificationAsync.mockRejectedValueOnce(new Error('bad trigger'));
    await replaceDoseAlarms([
      {
        id: 'medmate-dose:med:w0:08:00',
        title: 'Telma',
        body: 'body',
        trigger: { kind: 'weekly', weekday: 2, hour: 8, minute: 0 },
      },
    ]);
    expect(scheduleNotificationAsync).toHaveBeenCalled();

    scheduled.length = 0;
    scheduled.push({ identifier: 'other' }, { identifier: 'medmate-dose:left' });
    await cancelDoseAlarms();
    expect(scheduled).toEqual([{ identifier: 'other' }]);
  });

  it('returns denied or unavailable without scheduling, and reports taps', async () => {
    requestPermissionsAsync.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    await expect(ensureDoseAlarmsReady()).resolves.toBe('denied');

    getPermissionsAsync.mockRejectedValueOnce(new Error('missing'));
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('unavailable');

    resetDoseAlarmRuntime();
    setDoseAlarmModuleReader(() => null);
    await expect(ensureDoseAlarmsReady()).resolves.toBe('unavailable');
    await replaceDoseAlarms([
      {
        id: 'medmate-dose:med:w0:08:00',
        title: 'Telma',
        body: 'body',
        trigger: { kind: 'weekly', weekday: 2, hour: 8, minute: 0 },
      },
    ]);
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
    await cancelDoseAlarms();
    expect(doseAlarmOpenedApp()).toBe(false);
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();
    setDoseAlarmModuleReader(null);

    install({
      ExpoNotificationPermissionsModule: {},
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
      },
    });
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('unavailable');

    install({
      ExpoNotificationPermissionsModule: {
        getPermissionsAsync,
      },
      ExpoNotificationScheduler: {},
    });
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('unavailable');

    install({
      ExpoNotificationPermissionsModule: {
        getPermissionsAsync: async () => ({ status: 'denied' }),
      },
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
      },
    });
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('denied');

    install({
      ExpoNotificationScheduler: {
        getAllScheduledNotificationsAsync: async () => [{ identifier: 'medmate-dose:x' }],
      },
    });
    await cancelDoseAlarms();

    install({
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
      },
    });
    await cancelDoseAlarms();

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => {
          throw new Error('boom');
        },
        addListener: () => {
          throw new Error('boom');
        },
        removeListeners: jest.fn(),
      },
    });
    expect(doseAlarmOpenedApp()).toBe(false);
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();

    const opened = jest.fn();
    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => ({
          notification: {
            request: {
              identifier: 'medmate-dose:med:w0:08:00',
              content: { data: { kind: 'dose-reminder' } },
            },
          },
        }),
        addListener: (event: string, listener: (payload: unknown) => void) => {
          emitterListeners[event] = listener;
          return { remove() {} };
        },
        removeListeners: jest.fn(),
      },
    });
    expect(doseAlarmOpenedApp()).toBe(true);
    const service = createDoseAlarmService();
    expect(service.openedApp()).toBe(true);
    await service.ensureReady();
    await service.replace([]);
    await service.cancelAll();
    service.listenTap(() => undefined)();
    const stop = listenDoseAlarmTap(opened);
    emitterListeners.onDidReceiveNotificationResponse?.({
      notification: {
        request: {
          content: { data: { kind: 'dose-reminder' } },
        },
      },
    });
    emitterListeners.onDidReceiveNotificationResponse?.({
      notification: { request: { content: { data: { kind: 'other' } } } },
    });
    emitterListeners.onDidReceiveNotificationResponse?.({ notification: {} });
    emitterListeners.onDidReceiveNotificationResponse?.(null);
    expect(opened).toHaveBeenCalledTimes(1);
    stop();

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => ({ notification: { request: {} } }),
        addListener: () => ({ remove: undefined }),
      },
    });
    expect(doseAlarmOpenedApp()).toBe(false);
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => null,
        removeListeners: jest.fn(),
      },
    });
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();

    const platform = Platform as { OS: string };
    const previousOs = platform.OS;
    platform.OS = 'android';
    try {
      install(fullModules());
      setNotificationChannelAsync.mockRejectedValueOnce(new Error('channel'));
      resetDoseAlarmRuntime();
      getPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
      await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
      expect(setNotificationChannelAsync).toHaveBeenCalled();

      await replaceDoseAlarms([
        {
          id: 'medmate-dose:med:w0:08:00',
          title: 'Telma',
          body: 'body',
          trigger: { kind: 'weekly', weekday: 2, hour: 8, minute: 0 },
        },
        {
          id: 'medmate-dose:med:2026-12-01:20:00',
          title: 'Telma',
          body: 'body',
          trigger: { kind: 'date', at: new Date('2026-12-01T14:30:00.000Z') },
        },
      ]);
      expect(
        scheduleNotificationAsync.mock.calls.some(
          (call) => call[2]?.channelId === 'dose-reminders',
        ),
      ).toBe(true);

      install({
        ExpoNotificationPermissionsModule: {
          getPermissionsAsync: async () => ({ status: 'granted' }),
        },
        ExpoNotificationScheduler: {
          scheduleNotificationAsync,
        },
        ExpoNotificationChannelManager: {},
      });
      resetDoseAlarmRuntime();
      await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    } finally {
      platform.OS = previousOs;
    }

    getAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('list'));
    install(fullModules());
    await cancelDoseAlarms();

    install({
      ExpoNotificationPermissionsModule: {
        getPermissionsAsync: async () => ({ status: 'granted' }),
      },
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
        getAllScheduledNotificationsAsync: async () => [{ identifier: 'medmate-dose:x' }],
      },
    });
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    await cancelDoseAlarms();

    install({
      ExpoNotificationPermissionsModule: {
        getPermissionsAsync: async () => ({ status: 'granted' }),
      },
      ExpoNotificationScheduler: {
        scheduleNotificationAsync,
      },
      ExpoNotificationsHandlerModule: {
        addListener: (event: string, listener: (payload: unknown) => void) => {
          handlerListeners[event] = listener;
          return { remove() {} };
        },
        removeListeners: jest.fn(),
      },
    });
    resetDoseAlarmRuntime();
    await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    handlerListeners.onHandleNotification?.({ id: 'n2' });

    resetDoseAlarmRuntime();
    setDoseAlarmModuleReader(<T extends object>(name: string): T | null => {
      if (name === 'ExpoNotificationsHandlerModule') return null;
      if (name === 'ExpoNotificationPermissionsModule') {
        return { getPermissionsAsync: async () => ({ status: 'granted' }) } as T;
      }
      if (name === 'ExpoNotificationScheduler') {
        return { scheduleNotificationAsync } as T;
      }
      if (name === 'ExpoNotificationChannelManager') return {} as T;
      return null;
    });
    await expect(ensureDoseAlarmsReady()).resolves.toBe('ready');
    setDoseAlarmModuleReader(null);

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => ({ notification: null }),
      },
    });
    expect(doseAlarmOpenedApp()).toBe(false);

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => null,
        removeListeners: jest.fn(),
      },
    });
    legacyAddListenerMock().mockClear();
    const stopLegacy = listenDoseAlarmTap(() => undefined);
    expect(legacyAddListenerMock()).toHaveBeenCalled();
    stopLegacy();

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => null,
      },
    });
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();

    legacyAddListenerMock().mockImplementationOnce(() => {
      throw new Error('nope');
    });
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();

    install({
      ExpoNotificationsEmitter: {
        getLastNotificationResponse: () => null,
        addListener: () => {
          throw new Error('nope');
        },
      },
      ExpoNotificationsHandlerModule: {
        addListener: () => {
          throw new Error('nope');
        },
      },
    });
    resetDoseAlarmRuntime();
    expect(listenDoseAlarmTap(() => undefined)()).toBeUndefined();
  });
});
