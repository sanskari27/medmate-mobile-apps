import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore, type AppStore } from '../../../store/store';
import type { AuthApi } from '../api/auth.api';
import { useLogin } from './useLogin';

function wrapper(store: AppStore) {
  return function StoreWrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe('useLogin', () => {
  it('keeps digits and requests a code once the number is valid', async () => {
    let release: (mode: 'otp') => void = () => undefined;
    const authApi: AuthApi = {
      verifyOtp: jest.fn(),
      refresh: jest.fn(),
      sendOtp: jest.fn(
        () =>
          new Promise<'otp'>((resolve) => {
            release = resolve;
          }),
      ),
    };
    const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() });
    const { result } = renderHook(() => useLogin(), { wrapper: wrapper(store) });

    act(() => result.current.changePhone('98765'));
    expect(result.current.displayPhone).toBe('98765');
    expect(result.current.valid).toBe(false);
    act(() => result.current.submit());
    expect(authApi.sendOtp).not.toHaveBeenCalled();

    act(() => result.current.changePhone('9876543210'));
    act(() => result.current.submit());
    expect(result.current.busy).toBe(true);
    expect(authApi.sendOtp).toHaveBeenCalledTimes(1);
    act(() => result.current.submit());
    expect(authApi.sendOtp).toHaveBeenCalledTimes(1);

    await act(async () => {
      release('otp');
    });
    expect(result.current.error).toBeNull();
    expect(result.current.busy).toBe(false);
  });
});
