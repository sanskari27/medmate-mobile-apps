import { act } from '@testing-library/react-native';
import { Platform } from 'react-native';

import {
  idleProfileApi,
  renderWithStore,
  signedInState,
  signedOutState,
} from '../../../../test/render';
import { savePrivacy } from '../../profile/store/profile.slice';
import type { RootState } from '../../../store/root.reducer';
import type { PushSession } from '../../../services/push/session';
import type { PushData } from '../../../services/push/target';
import { useCustomerPush } from './useCustomerPush';

function Harness({
  push,
  navigation,
}: {
  push?: PushSession;
  navigation: { navigate: jest.Mock };
}) {
  useCustomerPush(navigation, push);
  return null;
}

function session(overrides: Partial<PushSession> = {}): PushSession {
  return {
    register: jest.fn(async () => () => undefined),
    unregister: jest.fn(async () => undefined),
    listen: jest.fn(() => () => undefined),
    ...overrides,
  };
}

function notificationsEnabled(): RootState {
  const state = signedInState();
  return {
    ...state,
    profile: {
      ...state.profile,
      privacyStatus: 'ready',
      privacy: {
        permissions: { location: false, notifications: true, camera: false },
        consents: { health: true, usage: false, offers: false, payments: false },
      },
    },
  };
}

describe('useCustomerPush', () => {
  beforeEach(() => {
    Platform.OS = 'android';
  });

  it('skips registration on iOS', async () => {
    Platform.OS = 'ios';
    const push = session();
    const view = renderWithStore(<Harness push={push} navigation={{ navigate: jest.fn() }} />, {
      preloadedState: notificationsEnabled(),
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(push.register).not.toHaveBeenCalled();
    expect(push.listen).not.toHaveBeenCalled();
    view.unmount();
  });

  it('loads privacy for a signed-in shopper and ignores a signed-out one', async () => {
    const push = session();
    const profileApi = idleProfileApi();
    const view = renderWithStore(<Harness push={push} navigation={{ navigate: jest.fn() }} />, {
      profileApi,
      preloadedState: signedInState(),
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(profileApi.readPrivacy).toHaveBeenCalled();
    expect(push.register).not.toHaveBeenCalled();
    view.unmount();

    renderWithStore(<Harness navigation={{ navigate: jest.fn() }} />, {
      preloadedState: signedOutState(),
    });
    expect(push.unregister).not.toHaveBeenCalled();
  });

  it('registers, opens an order, and removes the token when notifications are switched off', async () => {
    let opened: (data: PushData) => void = () => undefined;
    let resolveRegister: (stop: () => void) => void = () => undefined;
    const stop = jest.fn();
    const push = session({
      register: jest.fn(
        () =>
          new Promise<() => void>((resolve) => {
            resolveRegister = resolve;
          }),
      ),
      listen: jest.fn((listener: (data: PushData) => void) => {
        opened = listener;
        return jest.fn();
      }),
    });
    const navigation = { navigate: jest.fn() };
    const early = renderWithStore(<Harness push={push} navigation={navigation} />, {
      preloadedState: notificationsEnabled(),
    });
    await act(async () => {
      await Promise.resolve();
    });
    early.unmount();
    await act(async () => {
      resolveRegister(stop);
    });
    expect(stop).toHaveBeenCalled();

    const view = renderWithStore(<Harness push={push} navigation={navigation} />, {
      preloadedState: notificationsEnabled(),
    });
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      resolveRegister(() => undefined);
    });
    opened({ type: 'order', id: 'order-1' });
    expect(navigation.navigate).toHaveBeenCalledWith('OrderDetails', { orderId: 'order-1' });
    opened({});

    await act(async () => {
      await view.store.dispatch(
        savePrivacy({
          permissions: { location: false, notifications: false, camera: false },
          consents: { health: true, usage: false, offers: false, payments: false },
        }),
      );
    });
    expect(push.unregister).toHaveBeenCalled();
    view.unmount();
  });

  it('keeps the session when registration or token deletion fails', async () => {
    const push = session({
      register: jest.fn(async () => {
        throw new Error('offline');
      }),
      unregister: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const view = renderWithStore(<Harness push={push} navigation={{ navigate: jest.fn() }} />, {
      preloadedState: notificationsEnabled(),
    });
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      await view.store.dispatch(
        savePrivacy({
          permissions: { location: false, notifications: false, camera: false },
          consents: { health: true, usage: false, offers: false, payments: false },
        }),
      );
    });
    expect(push.unregister).toHaveBeenCalled();
  });
});
