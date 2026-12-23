import { act, fireEvent } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { pinMapTestId } from '../../features/address/components/PinMap/pin-map';
import { RootNavigator } from './RootNavigator';
import { ApiError } from '../../services/api/problem';
import { createMemorySessionStore } from '../../services/storage/session-store';
import { addressFixture } from '../../../test/address-fixture';
import { idleAddressApi, idleAuthApi, renderWithStore, signedOutState } from '../../../test/render';
import { sessionFixture } from '../../../test/session-fixture';
import { ACCESS_REFRESH_RETRY_MS } from '../../features/auth/utils/session-refresh';
import { splashFadeMs } from '../splash/SplashScreen/SplashScreen';
import { signOut } from '../../features/auth/store/auth.slice';
import {
  loginHeading,
  otpHeading,
  termsAgree,
  termsHeadingAccent,
} from '../../features/auth/utils/copy';
import { deliveryWindow } from '../../features/home/utils/copy';
import {
  addAddressLabel,
  addressHeadingAccent,
  customerNameLabel,
  deliverTo,
  labelHome,
  line1Label,
  line2Label,
  receiverNameLabel,
  saveAndDeliver,
  useMyNumber,
} from '../../features/address/utils/copy';

describe('RootNavigator', () => {
  let onAppState: ((state: AppStateStatus) => void) | null;

  beforeEach(() => {
    onAppState = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'change') onAppState = listener as (state: AppStateStatus) => void;
      return {
        remove: () => {
          if (onAppState === listener) onAppState = null;
        },
      };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('keeps the splash while the launch hold is on', () => {
    jest.useFakeTimers();
    try {
      const view = renderWithStore(<RootNavigator holdSplash />, {
        authApi: idleAuthApi(),
        preloadedState: signedOutState(),
      });
      act(() => {
        jest.advanceTimersByTime(splashFadeMs);
      });
      expect(view.getByText('Made in Bengaluru')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('fades the splash once the session is known', () => {
    jest.useFakeTimers();
    try {
      const view = renderWithStore(<RootNavigator />, {
        authApi: idleAuthApi(),
        preloadedState: signedOutState(),
      });
      expect(view.getByText('Made in Bengaluru')).toBeTruthy();
      act(() => {
        jest.advanceTimersByTime(splashFadeMs);
      });
      expect(view.queryByText('Made in Bengaluru')).toBeNull();
      expect(view.getByText(loginHeading)).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('walks from the number to the account and back', async () => {
    const view = renderWithStore(<RootNavigator />, { authApi: idleAuthApi() });
    expect(await view.findByText(loginHeading)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Mobile number'), '9876543210');
    fireEvent.press(view.getByLabelText('Get code'));
    expect(await view.findByText(otpHeading)).toBeTruthy();

    fireEvent.press(view.getByLabelText('Resend code'));
    expect(await view.findByText(otpHeading)).toBeTruthy();

    fireEvent.press(view.getByLabelText('Wrong number? Change it'));
    expect(view.getByText(loginHeading)).toBeTruthy();

    fireEvent.press(view.getByLabelText('Get code'));
    expect(await view.findByText(otpHeading)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Verification code'), '123456');
    fireEvent.press(view.getByLabelText('Verify and continue'));
    expect(await view.findByText(termsHeadingAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(termsAgree));
    expect(await view.findByText(addressHeadingAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addAddressLabel));
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302, Sri Sai Residency');
    fireEvent.changeText(view.getByLabelText(line2Label), '7th Cross, Jayanagar 4th Block');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.press(view.getByLabelText(useMyNumber));
    fireEvent(view.getByTestId(pinMapTestId), 'panDrag');
    fireEvent(view.getByTestId(pinMapTestId), 'regionChangeComplete', {
      latitude: 12.95,
      longitude: 77.61,
      latitudeDelta: 0.008,
      longitudeDelta: 0.008,
    });
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(await view.findByText(deliveryWindow)).toBeTruthy();

    await act(async () => {
      await view.store.dispatch(signOut());
    });
    expect(await view.findByText(loginHeading)).toBeTruthy();
  });

  it('stays on the address picker after terms when one address is already selected', async () => {
    const view = renderWithStore(<RootNavigator />, {
      authApi: idleAuthApi(),
      addressApi: idleAddressApi({
        list: jest.fn(async () => [addressFixture({ selected: true })]),
      }),
    });
    expect(await view.findByText(loginHeading)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Mobile number'), '9876543210');
    fireEvent.press(view.getByLabelText('Get code'));
    expect(await view.findByText(otpHeading)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Verification code'), '123456');
    fireEvent.press(view.getByLabelText('Verify and continue'));
    expect(await view.findByText(termsHeadingAccent)).toBeTruthy();
    fireEvent.press(view.getByLabelText(termsAgree));
    expect(await view.findByText(addressHeadingAccent)).toBeTruthy();
    expect(view.queryByText(deliveryWindow)).toBeNull();

    fireEvent.press(view.getByLabelText(deliverTo(labelHome)));
    expect(await view.findByText(deliveryWindow)).toBeTruthy();
  });

  it('opens the account when a saved session still refreshes', async () => {
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(sessionFixture());
    const view = renderWithStore(<RootNavigator />, {
      sessionStore,
      authApi: idleAuthApi({ refresh: jest.fn(async () => sessionFixture('restored')) }),
      addressApi: idleAddressApi({
        list: jest.fn(async () => [addressFixture({ selected: true })]),
      }),
    });
    expect(await view.findByText(deliveryWindow)).toBeTruthy();
    await act(async () => {
      await view.store.dispatch(signOut());
    });
    expect(await view.findByText(loginHeading)).toBeTruthy();
  });

  it('keeps the saved session and retries restore when refresh cannot reach the server', async () => {
    jest.useFakeTimers();
    try {
      const sessionStore = createMemorySessionStore();
      await sessionStore.write(sessionFixture());
      let failRefresh: (error: Error) => void = () => undefined;
      const refresh = jest.fn(
        () =>
          new Promise<ReturnType<typeof sessionFixture>>((_resolve, reject) => {
            failRefresh = reject;
          }),
      );
      const view = renderWithStore(<RootNavigator />, {
        sessionStore,
        authApi: idleAuthApi({ refresh }),
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(view.getByText('Made in Bengaluru')).toBeTruthy();
      expect(view.queryByText(loginHeading)).toBeNull();
      expect(view.store.getState().auth.status).toBe('unknown');
      expect(await sessionStore.read()).toMatchObject({ accessToken: 'access' });

      await act(async () => {
        await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
      });
      expect(refresh).toHaveBeenCalledTimes(1);

      await act(async () => {
        failRefresh(new ApiError(0, 'Network', 'offline'));
        await Promise.resolve();
        await Promise.resolve();
      });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(ACCESS_REFRESH_RETRY_MS);
      });
      expect(refresh).toHaveBeenCalledTimes(2);
      expect(view.store.getState().auth.status).toBe('unknown');

      onAppState?.('background');
      expect(refresh).toHaveBeenCalledTimes(2);

      await act(async () => {
        failRefresh(new ApiError(0, 'Network', 'offline'));
        await Promise.resolve();
        await Promise.resolve();
      });
      await act(async () => {
        onAppState?.('active');
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(refresh).toHaveBeenCalledTimes(3);
      expect(view.queryByText(loginHeading)).toBeNull();
      await act(async () => {
        failRefresh(new ApiError(0, 'Network', 'offline'));
        await Promise.resolve();
      });
      view.unmount();
    } finally {
      jest.useRealTimers();
    }
  });

  it('returns to login when the saved session is refused', async () => {
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(sessionFixture());
    const view = renderWithStore(<RootNavigator />, {
      sessionStore,
      authApi: idleAuthApi({
        refresh: jest.fn(async () => {
          throw new ApiError(401, 'Unauthorized', 'Session was not accepted');
        }),
      }),
    });
    expect(await view.findByText(loginHeading)).toBeTruthy();
  });
});
