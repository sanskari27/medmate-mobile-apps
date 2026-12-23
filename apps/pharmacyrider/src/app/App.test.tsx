import { act, render, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from '@expo-google-fonts/outfit';
import * as SecureStore from 'expo-secure-store';

import { signInHeading } from '../features/auth/utils/copy';
import { splashFadeMs } from './splash/SplashScreen/SplashScreen';
import { App } from './App';

jest.mock('@expo-google-fonts/outfit', () => ({
  useFonts: jest.fn(),
  Outfit_400Regular: 'Outfit_400Regular',
  Outfit_500Medium: 'Outfit_500Medium',
  Outfit_600SemiBold: 'Outfit_600SemiBold',
  Outfit_700Bold: 'Outfit_700Bold',
  Outfit_800ExtraBold: 'Outfit_800ExtraBold',
}));

function renderApp() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <App />
    </SafeAreaProvider>,
  );
}

describe('App', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('waits for Outfit', async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    renderApp();
    expect(await screen.findByText('Made in Bengaluru')).toBeTruthy();
    expect(screen.getByText('Mate Rider')).toBeTruthy();
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByText(signInHeading)).toBeNull();
  });

  it('shows the join screen after the splash has been up for a second', async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(useFonts).mockReturnValue([true, null]);
      renderApp();
      expect(screen.getByText('Made in Bengaluru')).toBeTruthy();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(999);
      });
      expect(screen.getByText('Made in Bengaluru')).toBeTruthy();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(1);
      });
      expect(screen.getByText('Made in Bengaluru')).toBeTruthy();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(splashFadeMs);
      });
      expect(screen.queryByText('Made in Bengaluru')).toBeNull();
      expect(screen.getByText(signInHeading)).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps the splash and the saved session when refresh cannot reach the server', async () => {
    jest.useFakeTimers();
    const appState: { onChange: ((state: AppStateStatus) => void) | null } = { onChange: null };
    const listen = jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'change') appState.onChange = listener as (state: AppStateStatus) => void;
      return {
        remove: () => {
          if (appState.onChange === listener) appState.onChange = null;
        },
      };
    });
    let failFetch: (error: Error) => void = () => undefined;
    const fetchMock = jest.spyOn(global, 'fetch').mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          failFetch = reject;
        }),
    );
    try {
      jest.mocked(useFonts).mockReturnValue([true, null]);
      await SecureStore.setItemAsync(
        'medmate.rider.session',
        JSON.stringify({
          accessToken: 'access',
          refreshToken: 'refresh',
          expiresIn: 900,
          account: { id: 'account-1', accountType: 'rider', phone: '+919876543210' },
        }),
      );
      renderApp();
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByText('Made in Bengaluru')).toBeTruthy();
      expect(screen.queryByText(signInHeading)).toBeNull();
      expect(await SecureStore.getItemAsync('medmate.rider.session')).toContain('refresh');
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        failFetch(new Error('offline'));
        await Promise.resolve();
        await Promise.resolve();
      });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_000);
      });
      expect(fetchMock.mock.calls.length).toBeGreaterThan(1);

      appState.onChange?.('background');
      const calls = fetchMock.mock.calls.length;
      await act(async () => {
        failFetch(new Error('offline'));
        await Promise.resolve();
        await Promise.resolve();
      });
      await act(async () => {
        appState.onChange?.('active');
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock.mock.calls.length).toBeGreaterThan(calls);
    } finally {
      fetchMock.mockRestore();
      listen.mockRestore();
      await SecureStore.deleteItemAsync('medmate.rider.session');
      jest.useRealTimers();
    }
  });
});
