import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import {
  idleAuthApi,
  idleCareApi,
  idleDoseAlarms,
  signedInState,
  signedOutState,
  storeWrapper,
  testExtra,
} from '../../../../test/render';
import { useDoseReminders } from './useDoseReminders';

describe('useDoseReminders', () => {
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
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('syncs when signed in and again when the app becomes active', async () => {
    const doseAlarms = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const careApi = idleCareApi();
    const store = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        careApi,
        undefined,
        doseAlarms,
      ),
      signedInState(),
    );
    const hook = renderHook(() => useDoseReminders(), { wrapper: storeWrapper(store) });

    await act(async () => {
      await Promise.resolve();
    });
    expect(doseAlarms.ensureReady).toHaveBeenCalled();

    await act(async () => {
      onChange?.('background');
      onChange?.('active');
      await Promise.resolve();
    });
    expect(jest.mocked(doseAlarms.ensureReady).mock.calls.length).toBeGreaterThan(1);

    hook.unmount();
    expect(onChange).toBeNull();
  });

  it('does nothing while signed out', async () => {
    const doseAlarms = idleDoseAlarms();
    const store = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        idleCareApi(),
        undefined,
        doseAlarms,
      ),
      signedOutState(),
    );
    renderHook(() => useDoseReminders(), { wrapper: storeWrapper(store) });
    await act(async () => {
      await Promise.resolve();
    });
    expect(doseAlarms.ensureReady).not.toHaveBeenCalled();
    expect(onChange).toBeNull();
  });
});
