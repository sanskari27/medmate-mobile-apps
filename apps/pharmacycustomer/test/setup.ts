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

jest.mock('react-native-webview', () => jest.requireActual('./webview-mock'));

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file://cache/',
  writeAsStringAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react') as typeof import('react');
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
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  getCurrentPositionAsync: jest.fn(),
}));

jest.mock('expo-secure-store', () => {
  const state = jest.requireActual('./secure-store-state') as typeof import('./secure-store-state');
  return {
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
