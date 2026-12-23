jest.mock('react-native-safe-area-context', () => {
  // Loaded inside the factory so the mock stays free of out-of-scope bindings.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react') as typeof import('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const Pass = ({ children }: { children?: unknown }) => children;
  return {
    SafeAreaProvider: Pass,
    SafeAreaView: Pass,
    SafeAreaInsetsContext: React.createContext(inset),
    SafeAreaFrameContext: React.createContext(frame),
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});

jest.mock('react-native-maps', () => jest.requireActual('./maps-mock'));

process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID ??= 'test-google-maps-android';
process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS ??= 'test-google-maps-ios';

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
  getPermissionsAsync: jest.fn(async () => ({ status: 'undetermined', canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(
    async (request: { identifier?: string }) => request.identifier ?? 'id',
  ),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  setNotificationHandler: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove() {} })),
  getLastNotificationResponse: jest.fn(() => null),
}));

const expoRuntime = globalThis as { expo?: { modules?: Record<string, object> } };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const notificationsMock = require('expo-notifications') as object;
expoRuntime.expo = {
  ...expoRuntime.expo,
  modules: {
    ...expoRuntime.expo?.modules,
    ExpoNotificationPermissionsModule: notificationsMock,
    ExpoNotificationScheduler: notificationsMock,
    ExpoNotificationChannelManager: notificationsMock,
    ExpoNotificationsHandlerModule: notificationsMock,
    ExpoNotificationsEmitter: notificationsMock,
  },
};

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file://cache/',
  writeAsStringAsync: jest.fn(async () => undefined),
  readAsStringAsync: jest.fn(async () => ''),
}));

jest.mock('react-native-webview', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react') as typeof import('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native') as typeof import('react-native');
  return {
    WebView: (props: { source?: { uri?: string; html?: string } }) =>
      React.createElement(View, {
        accessibilityLabel: props.source?.html ? 'pdf-pages' : 'pdf-file',
      }),
  };
});

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react') as typeof import('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pressable, Text } = require('react-native') as typeof import('react-native');
  return function Picker(props: { onChange?: (event: unknown, date?: Date) => void }) {
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(
        Pressable,
        {
          accessibilityLabel: 'Pick date',
          onPress: () => props.onChange?.({}, new Date('2026-12-01T10:00:00.000Z')),
        },
        React.createElement(Text, null, 'picker'),
      ),
      React.createElement(
        Pressable,
        {
          accessibilityLabel: 'Clear date',
          onPress: () => props.onChange?.({}, undefined),
        },
        React.createElement(Text, null, 'clear'),
      ),
    );
  };
});

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied', canAskAgain: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  hasServicesEnabledAsync: jest.fn(async () => true),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(async () => [
    {
      city: 'Bengaluru',
      district: 'Jayanagar',
      streetNumber: null,
      street: '7th Cross',
      subregion: null,
      region: null,
      postalCode: '560011',
      country: null,
      name: null,
      isoCountryCode: null,
      timezone: null,
      formattedAddress: null,
    },
  ]),
}));

jest.mock('expo-secure-store', () => {
  const state = jest.requireActual('./secure-store-state') as typeof import('./secure-store-state');
  return {
    getItem: (key: string) => state.secureMemory.get(key) ?? null,
    getItemAsync: (key: string) => Promise.resolve(state.secureMemory.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      state.secureMemory.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      state.secureMemory.delete(key);
      return Promise.resolve();
    },
  };
});

jest.mock('react-native-cashfree-pg-sdk', () => ({
  CFPaymentGatewayService: {
    setCallback: jest.fn(),
    removeCallback: jest.fn(),
    doWebPayment: jest.fn(),
  },
}));

jest.mock('cashfree-pg-api-contract', () => {
  class CFSession {
    sessionId: string;
    orderId: string;
    environment: string;
    constructor(sessionId: string, orderId: string, environment: string) {
      this.sessionId = sessionId;
      this.orderId = orderId;
      this.environment = environment;
    }
  }
  return {
    CFEnvironment: { SANDBOX: 'SANDBOX', PRODUCTION: 'PRODUCTION' },
    CFSession,
  };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { setCustomerPushSession } =
  require('../src/services/push/session') as typeof import('../src/services/push/session');
setCustomerPushSession({
  register: async () => () => undefined,
  unregister: async () => undefined,
  listen: () => () => undefined,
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
