import { requireOptionalNativeModule } from 'expo-modules-core';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Linking } from 'react-native';

export type DevicePermission = 'location' | 'notifications' | 'camera';

export type PermissionSnapshot = {
  status: 'granted' | 'denied' | 'undetermined';
  canAskAgain: boolean;
  known: boolean;
};

const unavailable: PermissionSnapshot = {
  status: 'undetermined',
  canAskAgain: false,
  known: false,
};

export async function readPermission(id: DevicePermission): Promise<PermissionSnapshot> {
  return load(id, false);
}

export async function applyPermissionChoice(
  id: DevicePermission,
  current: PermissionSnapshot | undefined,
): Promise<PermissionSnapshot> {
  if (
    current !== undefined &&
    (current.status === 'granted' || (current.status !== 'undetermined' && !current.canAskAgain))
  ) {
    await openPhoneSettings();
    return current;
  }
  const next = await load(id, true);
  if (next.status !== 'granted' && !next.canAskAgain) await openPhoneSettings();
  return next;
}

async function load(id: DevicePermission, ask: boolean): Promise<PermissionSnapshot> {
  try {
    return snapshot(await invoke(id, ask));
  } catch {
    return unavailable;
  }
}

const notificationRequest = { allowAlert: true, allowBadge: true, allowSound: true };

async function invoke(
  id: DevicePermission,
  ask: boolean,
): Promise<{ status?: string; canAskAgain?: boolean }> {
  if (id === 'location') {
    return ask
      ? Location.requestForegroundPermissionsAsync()
      : Location.getForegroundPermissionsAsync();
  }
  if (id === 'camera') {
    return ask
      ? ImagePicker.requestCameraPermissionsAsync()
      : ImagePicker.getCameraPermissionsAsync();
  }
  return callNative(
    'ExpoNotificationPermissionsModule',
    ask ? 'requestPermissionsAsync' : 'getPermissionsAsync',
    ask ? [notificationRequest] : [],
  );
}

function callNative(
  moduleName: string,
  method: string,
  args: unknown[],
): Promise<{ status?: string; canAskAgain?: boolean }> {
  // Loading expo-notifications evaluates requireNativeModule.
  // Metro reports that failure as fatal, so a dev build without the module cannot catch it.
  const native =
    requireOptionalNativeModule<
      Record<string, (...params: unknown[]) => Promise<{ status?: string; canAskAgain?: boolean }>>
    >(moduleName);
  const fn = native?.[method];
  if (typeof fn !== 'function') throw new Error('unavailable');
  return fn(...args);
}

function snapshot(response: { status?: string; canAskAgain?: boolean }): PermissionSnapshot {
  const status =
    response.status === 'granted' || response.status === 'denied'
      ? response.status
      : 'undetermined';
  return { status, canAskAgain: response.canAskAgain !== false, known: true };
}

async function openPhoneSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Settings can be missing on a simulator or in tests.
  }
}
