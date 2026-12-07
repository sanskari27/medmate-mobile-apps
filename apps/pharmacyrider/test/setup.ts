jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  getCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    canAskAgain: true,
  })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('react-native-maps', () => jest.requireActual('./maps-mock'));

jest.mock('@react-native-firebase/app', () => ({
  __esModule: true,
  getApp: () => ({}),
}));

jest.mock('@react-native-firebase/messaging', () => {
  const AuthorizationStatus = { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0, NOT_DETERMINED: -1 };
  const api = {
    getToken: jest.fn(async () => 'test-fcm-token-0123456789abcdef'),
    onTokenRefresh: jest.fn(() => () => undefined),
    onMessage: jest.fn(() => () => undefined),
    onNotificationOpenedApp: jest.fn(() => () => undefined),
    getInitialNotification: jest.fn(async () => null),
    requestPermission: jest.fn(async () => AuthorizationStatus.AUTHORIZED),
    registerDeviceForRemoteMessages: jest.fn(async () => undefined),
  };
  const call =
    (method: keyof typeof api) =>
    (messaging: typeof api, ...args: unknown[]) =>
      (messaging[method] as (...inner: unknown[]) => unknown)(...args);
  return {
    __esModule: true,
    default: () => api,
    AuthorizationStatus,
    getMessaging: () => api,
    getToken: call('getToken'),
    onTokenRefresh: call('onTokenRefresh'),
    onMessage: call('onMessage'),
    onNotificationOpenedApp: call('onNotificationOpenedApp'),
    getInitialNotification: call('getInitialNotification'),
    requestPermission: call('requestPermission'),
    registerDeviceForRemoteMessages: call('registerDeviceForRemoteMessages'),
  };
});

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove() {} })),
}));

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  ActivityType: { AutomotiveNavigation: 2 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  requestBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  startLocationUpdatesAsync: jest.fn(async () => undefined),
  stopLocationUpdatesAsync: jest.fn(async () => undefined),
  hasStartedLocationUpdatesAsync: jest.fn(async () => false),
  hasServicesEnabledAsync: jest.fn(async () => false),
  getCurrentPositionAsync: jest.fn(async () => null),
  getLastKnownPositionAsync: jest.fn(async () => null),
  geocodeAsync: jest.fn(async () => []),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { setRiderPushSession } =
  require('../src/services/push/session') as typeof import('../src/services/push/session');
setRiderPushSession({
  register: async () => () => undefined,
  unregister: async () => undefined,
  registered: () => false,
  listen: () => () => undefined,
});

jest.mock('expo-secure-store', () => {
  const memory = new Map<string, string>();
  return {
    getItemAsync: (key: string) => Promise.resolve(memory.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      memory.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      memory.delete(key);
      return Promise.resolve();
    },
  };
});

class SupportTestSocket {
  static all: SupportTestSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  sent: string[] = [];
  constructor(public url: string) {
    SupportTestSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.onclose?.();
  }
}

globalThis.WebSocket = SupportTestSocket as unknown as typeof WebSocket;
(globalThis as { __supportSockets?: SupportTestSocket[] }).__supportSockets = SupportTestSocket.all;
