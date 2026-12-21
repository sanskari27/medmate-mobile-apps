import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import {
  installRefresh,
  publishSession,
  setSessionAcceptor,
} from '../../../services/api/session-bridge';
import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore, type AppStore } from '../../../store/store';
import { idleAuthApi, signedInState, testExtra } from '../../../../test/render';
import { sessionFixture } from '../../../../test/session-fixture';
import { createAuthApi, type AuthApi } from '../api/auth.api';
import { phoneChanged, verifyOtp } from '../store/auth.slice';
import type { Session } from '../../../types/session';
import { useBoundSession } from './useBoundSession';

jest.mock('../../../services/api/session-bridge', () => {
  const actual = jest.requireActual('../../../services/api/session-bridge');
  return {
    ...actual,
    installRefresh: jest.fn((refresh: ((token: string) => Promise<Session>) | null) =>
      actual.installRefresh(refresh),
    ),
    setSessionAcceptor: jest.fn((next: ((session: Session | null) => void) | null) =>
      actual.setSessionAcceptor(next),
    ),
    publishSession: jest.fn((session: Session | null) => actual.publishSession(session)),
  };
});

jest.mock('../api/auth.api', () => {
  const actual = jest.requireActual('../api/auth.api');
  return { ...actual, createAuthApi: jest.fn(actual.createAuthApi) };
});

function wrapper(store: AppStore) {
  return function StoreWrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe('useBoundSession', () => {
  afterEach(() => {
    installRefresh(null);
    setSessionAcceptor(null);
    publishSession(null);
    jest.mocked(createAuthApi).mockClear();
  });

  it('refreshes through the API and keeps the stored session in step', async () => {
    const renewed = sessionFixture('renewed');
    const refresh = jest.fn(async () => renewed);
    jest.mocked(createAuthApi).mockReturnValue({
      sendOtp: jest.fn(),
      verifyOtp: jest.fn(),
      refresh,
      signOut: jest.fn(),
    } as AuthApi);

    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedInState(),
    );
    const { unmount } = renderHook(() => useBoundSession(), { wrapper: wrapper(store) });

    const bound = jest.mocked(installRefresh).mock.calls.at(-1)?.[0];
    await bound?.('refresh');
    expect(refresh).toHaveBeenCalledWith('refresh');

    const accept = jest.mocked(setSessionAcceptor).mock.calls.at(-1)?.[0];
    await act(async () => {
      accept?.(sessionFixture());
      accept?.(null);
    });
    expect(store.getState().auth.session).toBeNull();

    const signing = createAppStore(testExtra(idleAuthApi(), createMemorySessionStore()));
    const again = renderHook(() => useBoundSession(), { wrapper: wrapper(signing) });
    await act(async () => {
      signing.dispatch(phoneChanged('9876543210'));
      await signing.dispatch(verifyOtp('123456'));
    });
    expect(jest.mocked(publishSession)).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'access' }),
    );

    const acceptAgain = jest.mocked(setSessionAcceptor).mock.calls.at(-1)?.[0];
    await act(async () => {
      acceptAgain?.(renewed);
      acceptAgain?.(null);
    });
    expect(signing.getState().auth.session).toBeNull();
    expect(signing.getState().auth.status).toBe('signedOut');

    unmount();
    again.unmount();
    expect(jest.mocked(installRefresh)).toHaveBeenCalledWith(null);
    expect(jest.mocked(setSessionAcceptor)).toHaveBeenCalledWith(null);
  });
});
