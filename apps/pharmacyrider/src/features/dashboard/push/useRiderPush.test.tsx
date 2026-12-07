import { act, render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { installIdleRiderPush, useRiderPush } from './useRiderPush';
import { riderPushSession, type RiderPushSession } from '../../../services/push/session';

function Harness({ token, push }: { token: string; push?: RiderPushSession }) {
  useRiderPush(token, push);
  return null;
}

describe('useRiderPush', () => {
  beforeEach(() => {
    Platform.OS = 'android';
  });

  it('skips registration on iOS', () => {
    Platform.OS = 'ios';
    const push: RiderPushSession = {
      register: jest.fn(async () => () => undefined),
      unregister: jest.fn(async () => undefined),
      registered: () => false,
      listen: jest.fn(() => () => undefined),
    };
    render(<Harness token="access" push={push} />);
    expect(push.register).not.toHaveBeenCalled();
    expect(push.listen).not.toHaveBeenCalled();
  });

  it('does nothing without a session token', () => {
    const push: RiderPushSession = {
      register: jest.fn(async () => () => undefined),
      unregister: jest.fn(async () => undefined),
      registered: () => false,
      listen: jest.fn(() => () => undefined),
    };
    render(<Harness token="" push={push} />);
    expect(push.register).not.toHaveBeenCalled();
  });

  it('registers and drops the token on unmount, including a late registration', async () => {
    let resolveRegister: (stop: () => void) => void = () => undefined;
    const stop = jest.fn();
    const push: RiderPushSession = {
      register: jest.fn(
        () =>
          new Promise<() => void>((resolve) => {
            resolveRegister = resolve;
          }),
      ),
      unregister: jest.fn(async () => undefined),
      registered: () => false,
      listen: jest.fn(() => () => undefined),
    };
    const early = render(<Harness token="access" push={push} />);
    early.unmount();
    await act(async () => {
      resolveRegister(stop);
    });
    expect(stop).toHaveBeenCalled();

    const view = render(<Harness token="access" push={push} />);
    await act(async () => {
      resolveRegister(() => undefined);
    });
    view.unmount();
    expect(push.unregister).toHaveBeenCalledWith('access');
  });

  it('ignores a failed registration or token delete', async () => {
    const push: RiderPushSession = {
      register: jest.fn(async () => {
        throw new Error('offline');
      }),
      unregister: jest.fn(async () => {
        throw new Error('offline');
      }),
      registered: () => false,
      listen: jest.fn(() => () => undefined),
    };
    const view = render(<Harness token="access" push={push} />);
    await act(async () => {
      await Promise.resolve();
    });
    view.unmount();
    await act(async () => {
      await Promise.resolve();
    });
    installIdleRiderPush();
    render(<Harness token="" />);
    const idle = riderPushSession('http://api.test');
    expect(idle.registered()).toBe(false);
    const idleStop = await idle.register('access');
    idleStop();
    await idle.unregister('access');
    idle.listen()();
  });
});
