jest.mock('react-native-maps', () => jest.requireActual('./maps-mock'));

jest.mock('@react-native-firebase/app', () => ({ __esModule: true }));

jest.mock('@react-native-firebase/messaging', () => {
  const AuthorizationStatus = { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0, NOT_DETERMINED: -1 };
  const api = {
    getToken: jest.fn(async () => 'test-fcm-token-0123456789abcdef'),
    onTokenRefresh: jest.fn(() => () => undefined),
    onMessage: jest.fn(() => () => undefined),
    onNotificationOpenedApp: jest.fn(() => () => undefined),
    getInitialNotification: jest.fn(async () => null),
    requestPermission: jest.fn(async () => AuthorizationStatus.AUTHORIZED),
  };
  return { __esModule: true, default: () => api, AuthorizationStatus };
});

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove() {} })),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { setRiderPushSession } =
  require('../src/services/push/session') as typeof import('../src/services/push/session');
setRiderPushSession({
  register: async () => () => undefined,
  unregister: async () => undefined,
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
