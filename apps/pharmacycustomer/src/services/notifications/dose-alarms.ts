import { LegacyEventEmitter, requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

export const doseAlarmChannelId = 'dose-reminders';
export const doseAlarmIdPrefix = 'medmate-dose:';

export type DoseAlarmReady = 'ready' | 'denied' | 'unavailable';

export type PlannedDoseAlarm = {
  id: string;
  title: string;
  body: string;
  trigger:
    | { kind: 'weekly'; weekday: number; hour: number; minute: number }
    | { kind: 'date'; at: Date };
};

type SchedulerModule = {
  scheduleNotificationAsync?: (
    identifier: string,
    content: Record<string, unknown>,
    trigger: Record<string, unknown>,
  ) => Promise<string>;
  cancelScheduledNotificationAsync?: (identifier: string) => Promise<void>;
  getAllScheduledNotificationsAsync?: () => Promise<{ identifier: string }[]>;
};

type PermissionsModule = {
  getPermissionsAsync?: () => Promise<{ status?: string; canAskAgain?: boolean }>;
  requestPermissionsAsync?: (
    request: Record<string, boolean>,
  ) => Promise<{ status?: string; canAskAgain?: boolean }>;
};

type ChannelModule = {
  setNotificationChannelAsync?: (
    channelId: string,
    channel: Record<string, unknown>,
  ) => Promise<unknown>;
};

type HandlerModule = {
  handleNotificationAsync?: (
    notificationId: string,
    behavior: Record<string, boolean>,
  ) => Promise<void>;
  addListener?: (event: string, listener: (event: unknown) => void) => { remove(): void };
};

type EmitterModule = {
  getLastNotificationResponse?: () => unknown;
  addListener?: (event: string, listener: (event: unknown) => void) => { remove(): void };
};

const notificationRequest = { allowAlert: true, allowBadge: true, allowSound: true };

let handlerAttached = false;

type ModuleReader = <T extends object>(name: string) => T | null;

function defaultModuleReader<T extends object>(name: string): T | null {
  return requireOptionalNativeModule(name);
}

let readNativeModule: ModuleReader = defaultModuleReader;

/** Test helper so each suite can re-attach the foreground handler. */
export function resetDoseAlarmRuntime(): void {
  handlerAttached = false;
  readNativeModule = defaultModuleReader;
}

/** Test helper to force missing native modules. */
export function setDoseAlarmModuleReader(reader: ModuleReader | null): void {
  readNativeModule = reader ?? defaultModuleReader;
}

export async function ensureDoseAlarmsReady(): Promise<DoseAlarmReady> {
  const permissions = nativeModule<PermissionsModule>('ExpoNotificationPermissionsModule');
  const scheduler = nativeModule<SchedulerModule>('ExpoNotificationScheduler');
  if (permissions === null || scheduler === null) return 'unavailable';
  if (typeof permissions.getPermissionsAsync !== 'function') return 'unavailable';
  if (typeof scheduler.scheduleNotificationAsync !== 'function') return 'unavailable';

  try {
    let status = await permissions.getPermissionsAsync();
    if (
      status?.status !== 'granted' &&
      typeof permissions.requestPermissionsAsync === 'function'
    ) {
      status = await permissions.requestPermissionsAsync(notificationRequest);
    }
    if (status?.status !== 'granted') return 'denied';
  } catch {
    return 'unavailable';
  }

  await ensureAndroidChannel();
  attachForegroundHandler();
  return 'ready';
}

export async function replaceDoseAlarms(alarms: PlannedDoseAlarm[]): Promise<void> {
  const scheduler = nativeModule<SchedulerModule>('ExpoNotificationScheduler');
  if (scheduler === null || typeof scheduler.scheduleNotificationAsync !== 'function') return;

  await cancelDoseAlarms();
  for (const alarm of alarms) {
    try {
      await scheduler.scheduleNotificationAsync(
        alarm.id,
        {
          title: alarm.title,
          body: alarm.body,
          sound: true,
          data: { kind: 'dose-reminder' },
          ...(Platform.OS === 'android' ? { channelId: doseAlarmChannelId } : {}),
        },
        nativeTrigger(alarm),
      );
    } catch {
      // A single bad trigger must not stop the rest of the set.
    }
  }
}

export async function cancelDoseAlarms(): Promise<void> {
  const scheduler = nativeModule<SchedulerModule>('ExpoNotificationScheduler');
  if (scheduler === null) return;
  if (typeof scheduler.getAllScheduledNotificationsAsync === 'function') {
    try {
      const pending = await scheduler.getAllScheduledNotificationsAsync();
      for (const item of pending) {
        if (!isDoseAlarmId(item.identifier)) continue;
        if (typeof scheduler.cancelScheduledNotificationAsync === 'function') {
          await scheduler.cancelScheduledNotificationAsync(item.identifier);
        }
      }
      return;
    } catch {
      // Fall through to a no-op when the list cannot be read.
    }
  }
}

export function doseAlarmOpenedApp(): boolean {
  const emitter = nativeModule<EmitterModule>('ExpoNotificationsEmitter');
  if (emitter === null || typeof emitter.getLastNotificationResponse !== 'function') return false;
  try {
    return isDoseResponse(emitter.getLastNotificationResponse());
  } catch {
    return false;
  }
}

export function listenDoseAlarmTap(onTap: () => void): () => void {
  const emitter = nativeModule<EmitterModule>('ExpoNotificationsEmitter');
  if (emitter === null) return () => undefined;
  return subscribe(emitter, 'onDidReceiveNotificationResponse', (response: unknown) => {
    if (isDoseResponse(response)) onTap();
  });
}

function nativeTrigger(alarm: PlannedDoseAlarm): Record<string, unknown> {
  if (alarm.trigger.kind === 'weekly') {
    return {
      type: 'weekly',
      weekday: alarm.trigger.weekday,
      hour: alarm.trigger.hour,
      minute: alarm.trigger.minute,
      ...(Platform.OS === 'android' ? { channelId: doseAlarmChannelId } : {}),
    };
  }
  return {
    type: 'date',
    timestamp: alarm.trigger.at.getTime(),
    ...(Platform.OS === 'android' ? { channelId: doseAlarmChannelId } : {}),
  };
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channels = nativeModule<ChannelModule>('ExpoNotificationChannelManager');
  if (channels === null || typeof channels.setNotificationChannelAsync !== 'function') return;
  try {
    await channels.setNotificationChannelAsync(doseAlarmChannelId, {
      name: 'Dose reminders',
      importance: 6,
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
      bypassDnd: false,
      lockscreenVisibility: 1,
      enableLights: false,
    });
  } catch {
    // Channel setup is best-effort on a build without the module methods.
  }
}

function attachForegroundHandler(): void {
  if (handlerAttached) return;
  const handler = nativeModule<HandlerModule>('ExpoNotificationsHandlerModule');
  if (handler === null) return;
  const stop = subscribe(handler, 'onHandleNotification', (event: unknown) => {
    const id = notificationId(event);
    if (id === null || typeof handler.handleNotificationAsync !== 'function') return;
    void handler.handleNotificationAsync(id, {
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    });
  });
  if (stop !== noop) handlerAttached = true;
}

function subscribe(
  module: {
    addListener?: (event: string, listener: (payload: unknown) => void) => { remove(): void };
    removeListeners?: unknown;
  },
  event: string,
  listener: (payload: unknown) => void,
): () => void {
  try {
    if (typeof module.addListener === 'function') {
      const subscription = module.addListener(event, listener);
      if (subscription !== null && typeof subscription.remove === 'function') {
        return () => subscription.remove();
      }
      return noop;
    }
    // Without removeListeners, LegacyEventEmitter falls back to the global device bus.
    if (typeof module.removeListeners !== 'function') return noop;
    const bus = new LegacyEventEmitter(module as object);
    const subscription = bus.addListener(event, listener);
    return () => subscription.remove();
  } catch {
    return noop;
  }
}

function noop(): void {}

function notificationId(event: unknown): string | null {
  if (!isRecord(event)) return null;
  if (typeof event.id === 'string') return event.id;
  return null;
}

export function isDoseAlarmId(id: string): boolean {
  return id.startsWith(doseAlarmIdPrefix);
}

function isDoseResponse(response: unknown): boolean {
  if (!isRecord(response)) return false;
  const notification = response.notification;
  if (!isRecord(notification)) return false;
  const request = notification.request;
  if (!isRecord(request)) return false;
  if (typeof request.identifier === 'string' && isDoseAlarmId(request.identifier)) return true;
  const content = request.content;
  if (!isRecord(content)) return false;
  const data = content.data;
  return isRecord(data) && data.kind === 'dose-reminder';
}

function nativeModule<T extends object>(name: string): T | null {
  return readNativeModule<T>(name);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function createDoseAlarmService(): {
  ensureReady: typeof ensureDoseAlarmsReady;
  replace: typeof replaceDoseAlarms;
  cancelAll: typeof cancelDoseAlarms;
  openedApp: typeof doseAlarmOpenedApp;
  listenTap: typeof listenDoseAlarmTap;
} {
  return {
    ensureReady: ensureDoseAlarmsReady,
    replace: replaceDoseAlarms,
    cancelAll: cancelDoseAlarms,
    openedApp: doseAlarmOpenedApp,
    listenTap: listenDoseAlarmTap,
  };
}

export type DoseAlarmService = ReturnType<typeof createDoseAlarmService>;
