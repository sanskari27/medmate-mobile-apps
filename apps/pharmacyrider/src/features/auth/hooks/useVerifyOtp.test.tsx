import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore, type AppStore } from '../../../store/store';
import type { AuthApi } from '../api/auth.api';
import type { Session } from '../types/auth';
import { phoneChanged } from '../store/auth.slice';
import { useVerifyOtp } from './useVerifyOtp';

function wrapper(store: AppStore) {
  return function StoreWrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe('useVerifyOtp', () => {
  it('sends the 6-digit code and ignores a second tap while it is in flight', async () => {
    let releaseVerify: (value: Session) => void = () => undefined;
    let releaseSend: (mode: 'otp') => void = () => undefined;
    const authApi: AuthApi = {
      refresh: jest.fn(async () => session()),
      verifyOtp: jest.fn(
        () =>
          new Promise((resolve) => {
            releaseVerify = resolve;
          }),
      ),
      sendOtp: jest.fn(
        () =>
          new Promise<'otp'>((resolve) => {
            releaseSend = resolve;
          }),
      ),
    };
    const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() });
    store.dispatch(phoneChanged('9876543210'));
    const { result } = renderHook(() => useVerifyOtp(), { wrapper: wrapper(store) });

    act(() => result.current.submit());
    expect(authApi.verifyOtp).not.toHaveBeenCalled();
    act(() => result.current.setCode('12ab345678'));
    expect(result.current.code).toBe('123456');
    expect(result.current.phoneLabel).toBe('+91 98765 43210');

    act(() => result.current.submit());
    expect(result.current.busy).toBe(true);
    expect(authApi.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456');
    act(() => result.current.submit());
    expect(authApi.verifyOtp).toHaveBeenCalledTimes(1);
    await act(async () => {
      releaseVerify(session());
    });

    act(() => result.current.resend());
    expect(authApi.sendOtp).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(true);
    act(() => result.current.resend());
    expect(authApi.sendOtp).toHaveBeenCalledTimes(1);
    await act(async () => {
      releaseSend('otp');
    });
  });
});

function session(): Session {
  return {
    accessToken: 'access',
    refreshToken: 'refresh',
    expiresIn: 900,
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
