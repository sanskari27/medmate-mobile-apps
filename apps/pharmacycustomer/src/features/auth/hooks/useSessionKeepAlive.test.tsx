import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { ApiError } from '../../../services/api/problem';
import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import {
  idleAuthApi,
  signedInState,
  signedOutState,
  storeWrapper,
  testExtra,
} from '../../../../test/render';
import { sessionFixture } from '../../../../test/session-fixture';
import { ACCESS_REFRESH_RETRY_MS, refreshDelayMs } from '../utils/session-refresh';
import { useSessionKeepAlive } from './useSessionKeepAlive';

const wait = refreshDelayMs(900);

describe('useSessionKeepAlive', () => {
  let onChange: ((state: AppStateStatus) => void) | null;

  beforeEach(() => {
    onChange = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'change') onChange = listener;
      return {
        remove: () => {
          if (onChange === listener) onChange = null;
        },
      };
    });
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  function mount(authApi = idleAuthApi(), preloaded = signedInState()) {
    const sessionStore = createMemorySessionStore();
    const store = createAppStore(testExtra(authApi, sessionStore), preloaded);
    const hook = renderHook(() => useSessionKeepAlive(), { wrapper: storeWrapper(store) });
    return { ...hook, store, authApi, sessionStore };
  }

  it('does nothing while signed out', async () => {
    const { authApi } = mount(idleAuthApi(), signedOutState());
    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    expect(authApi.refresh).not.toHaveBeenCalled();
    expect(onChange).toBeNull();
  });

  it('refreshes before the access token expires and again for the next token', async () => {
    const authApi = idleAuthApi({
      refresh: jest
        .fn()
        .mockResolvedValueOnce(sessionFixture('second'))
        .mockResolvedValueOnce(sessionFixture('third')),
    });
    const { store, sessionStore } = mount(authApi);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait - 1);
    });
    expect(authApi.refresh).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(authApi.refresh).toHaveBeenCalledWith('refresh');
    expect(store.getState().auth.session?.accessToken).toBe('second');
    expect(await sessionStore.read()).toMatchObject({ accessToken: 'second' });

    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    expect(store.getState().auth.session?.accessToken).toBe('third');
  });

  it('retries when the refresh does not reach the server', async () => {
    const authApi = idleAuthApi({
      refresh: jest
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockRejectedValueOnce(new ApiError(503, 'Unavailable', 'Try again'))
        .mockResolvedValueOnce(sessionFixture('second')),
    });
    const { store } = mount(authApi);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    expect(store.getState().auth.status).toBe('signedIn');
    expect(store.getState().auth.session?.accessToken).toBe('access');

    await act(async () => {
      await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
    });
    expect(authApi.refresh).toHaveBeenCalledTimes(2);
    expect(store.getState().auth.session?.accessToken).toBe('access');

    await act(async () => {
      await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
    });
    expect(store.getState().auth.session?.accessToken).toBe('second');
  });

  it('signs out when the server refuses the refresh token', async () => {
    const authApi = idleAuthApi({
      refresh: jest.fn(async () => {
        throw new ApiError(401, 'Unauthorized', 'Session was not accepted');
      }),
    });
    const { store, sessionStore } = mount(authApi);
    await sessionStore.write(sessionFixture());

    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    expect(store.getState().auth.status).toBe('signedOut');
    expect(await sessionStore.read()).toBeNull();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
    });
    expect(authApi.refresh).toHaveBeenCalledTimes(1);
  });

  it('refreshes when the app becomes active after the token is due', async () => {
    let release: (session: ReturnType<typeof sessionFixture>) => void = () => undefined;
    const authApi = idleAuthApi({
      refresh: jest.fn(
        () =>
          new Promise<ReturnType<typeof sessionFixture>>((resolve) => {
            release = resolve;
          }),
      ),
    });
    const { store, unmount } = mount(authApi);

    act(() => onChange?.('background'));
    act(() => onChange?.('active'));
    expect(authApi.refresh).not.toHaveBeenCalled();

    act(() => {
      jest.setSystemTime(Date.now() + wait);
      onChange?.('active');
      onChange?.('active');
    });
    expect(authApi.refresh).toHaveBeenCalledTimes(1);

    await act(async () => {
      release(sessionFixture('second'));
    });
    expect(store.getState().auth.session?.accessToken).toBe('second');

    unmount();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    expect(authApi.refresh).toHaveBeenCalledTimes(1);
  });

  it('does not retry a refresh that was cancelled', async () => {
    let rejectRefresh: (error: Error) => void = () => undefined;
    const authApi = idleAuthApi({
      refresh: jest.fn(
        () =>
          new Promise<ReturnType<typeof sessionFixture>>((_resolve, reject) => {
            rejectRefresh = reject;
          }),
      ),
    });
    const { unmount } = mount(authApi);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(wait);
    });
    unmount();
    await act(async () => {
      rejectRefresh(new Error('offline'));
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
    });
    expect(authApi.refresh).toHaveBeenCalledTimes(1);
  });
});
