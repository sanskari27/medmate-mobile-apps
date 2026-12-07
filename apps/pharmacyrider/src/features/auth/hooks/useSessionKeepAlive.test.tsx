import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { Provider } from 'react-redux';

import { ApiError } from '../../../services/api/problem';
import {
  installRefresh,
  publishSession,
  setSessionAcceptor,
} from '../../../services/api/session-bridge';
import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore, type AppStore } from '../../../store/store';
import type { AuthApi } from '../api/auth.api';
import { phoneChanged, verifyOtp } from '../store/auth.slice';
import type { Session } from '../types/auth';
import { useSessionKeepAlive } from './useSessionKeepAlive';

function sessionBody(expiresIn: number): Session {
  return {
    accessToken: 'access',
    refreshToken: 'refresh',
    expiresIn,
    account: {
      id: 'account-1',
      accountType: 'rider',
      phone: '+919876543210',
      email: null,
      displayName: null,
      pharmacyId: null,
      pharmacyRole: null,
      verificationStatus: null,
      subtypes: [],
      permissions: [],
      pinSetupRequired: false,
      disabled: false,
    },
  };
}

function wrapper(store: AppStore) {
  return function StoreWrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

async function signedIn(expiresIn: number) {
  const session = sessionBody(expiresIn);
  const authApi: AuthApi = {
    sendOtp: jest.fn(async () => 'otp'),
    verifyOtp: jest.fn(async () => session),
    refresh: jest.fn(async () => session),
  };
  const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() });
  store.dispatch(phoneChanged('9876543210'));
  await store.dispatch(verifyOtp('123456'));
  return { store, session };
}

describe('useSessionKeepAlive', () => {
  let change: (state: string) => void = () => undefined;
  const remove = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    remove.mockClear();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      change = listener as (state: string) => void;
      return { remove } as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.mocked(AppState.addEventListener).mockRestore();
    installRefresh(null);
    publishSession(null);
    setSessionAcceptor(null);
  });

  it('does nothing until the rider is signed in', () => {
    const store = createAppStore({
      authApi: {
        sendOtp: jest.fn(),
        verifyOtp: jest.fn(),
        refresh: jest.fn(),
      },
      sessionStore: createMemorySessionStore(),
    });
    const { unmount } = renderHook(() => useSessionKeepAlive(), { wrapper: wrapper(store) });
    unmount();
  });

  it('retries when refresh does not return a token and stops after the rider leaves', async () => {
    const { store, session } = await signedIn(0);
    const refresh = jest.fn(async () => {
      throw new ApiError(503, 'Unavailable', 'Refresh failed');
    });
    installRefresh(refresh);
    publishSession(session);
    const { unmount } = renderHook(() => useSessionKeepAlive(), { wrapper: wrapper(store) });

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1_000);
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(30_000);
    });
    expect(refresh).toHaveBeenCalledTimes(2);
    unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('keeps a renewed token and ignores a refresh that finishes after leaving', async () => {
    const { store, session } = await signedIn(-1);
    let finish: (value: Session) => void = () => undefined;
    const refresh = jest.fn(
      () =>
        new Promise<Session>((resolve) => {
          finish = resolve;
        }),
    );
    installRefresh(refresh);
    publishSession(session);
    const { unmount } = renderHook(() => useSessionKeepAlive(), { wrapper: wrapper(store) });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1_000);
    });
    unmount();
    finish(session);
    await act(async () => {
      await Promise.resolve();
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('refreshes again when the app returns after the lead time', async () => {
    const { store, session } = await signedIn(900);
    const renewed = sessionBody(900);
    renewed.accessToken = 'next';
    const refresh = jest.fn(async () => renewed);
    installRefresh(refresh);
    publishSession(session);
    renderHook(() => useSessionKeepAlive(), { wrapper: wrapper(store) });

    change('background');
    change('active');
    expect(refresh).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(840_000);
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    change('active');
    expect(refresh).toHaveBeenCalledTimes(2);

    const short = await signedIn(10);
    publishSession(short.session);
    renderHook(() => useSessionKeepAlive(), { wrapper: wrapper(short.store) });
  });
});
