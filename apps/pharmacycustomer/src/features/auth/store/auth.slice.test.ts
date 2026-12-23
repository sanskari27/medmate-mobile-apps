import { ApiError } from '../../../services/api/problem';
import {
  createMemorySessionStore,
  type SessionStore,
} from '../../../services/storage/session-store';
import { selectAccountPhone } from '../../../store/selectors/auth.selectors';
import { createAppStore } from '../../../store/store';
import { sessionFixture } from '../../../../test/session-fixture';
import { idleAuthApi, signedInState, testExtra } from '../../../../test/render';
import { pinModeMessage } from '../utils/copy';
import {
  challengeReset,
  initialAuthState,
  phoneChanged,
  refreshSession,
  restoreSession,
  sendOtp,
  signOut,
  accountNamed,
  sessionDropped,
  sessionRenewed,
  termsAccepted,
  verifyOtp,
} from './auth.slice';

function harness(overrides: Parameters<typeof idleAuthApi>[0] = {}) {
  const sessionStore = createMemorySessionStore();
  const authApi = idleAuthApi(overrides);
  const store = createAppStore(testExtra(authApi, sessionStore));
  return { store, authApi, sessionStore };
}

describe('auth slice', () => {
  it('sends a code for an Indian mobile', async () => {
    const { store, authApi } = harness();
    await store.dispatch(sendOtp());
    expect(authApi.sendOtp).not.toHaveBeenCalled();
    expect(store.getState().auth.error).toBe('Enter an Indian mobile number');

    store.dispatch(accountNamed({ displayName: 'Asha', email: null }));
    expect(store.getState().auth.session).toBeNull();
    store.dispatch(phoneChanged('98ab76543210999'));
    expect(store.getState().auth.phone).toBe('9876543210');
    await store.dispatch(sendOtp());
    expect(authApi.sendOtp).toHaveBeenCalledWith('+919876543210');
    expect(store.getState().auth.challenge).toBe('codeSent');

    store.dispatch(challengeReset());
    expect(store.getState().auth.challenge).toBe('idle');
  });

  it('keeps the shopper on the number when the server asks for a PIN or rejects the send', async () => {
    const pin = harness({ sendOtp: jest.fn(async () => 'pin' as const) });
    pin.store.dispatch(phoneChanged('9876543210'));
    await pin.store.dispatch(sendOtp());
    expect(pin.store.getState().auth.error).toBe(pinModeMessage);

    const failed = harness({
      sendOtp: jest.fn(async () => {
        throw new ApiError(503, 'OTP unavailable', 'OTP could not be sent');
      }),
    });
    failed.store.dispatch(phoneChanged('9876543210'));
    await failed.store.dispatch(sendOtp());
    expect(failed.store.getState().auth.error).toBe('OTP could not be sent');
    failed.store.dispatch(sendOtp.rejected(null, 'request', undefined, ''));
    expect(failed.store.getState().auth.error).toBe('Something went wrong');
  });

  it('verifies a 6-digit code and stores the session', async () => {
    const { store, authApi, sessionStore } = harness();
    await store.dispatch(verifyOtp('12'));
    expect(authApi.verifyOtp).not.toHaveBeenCalled();
    store.dispatch(phoneChanged('123'));
    await store.dispatch(verifyOtp('123456'));
    expect(authApi.verifyOtp).not.toHaveBeenCalled();

    store.dispatch(phoneChanged('9876543210'));
    await store.dispatch(verifyOtp('123456'));
    expect(authApi.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456');
    expect(store.getState().auth.status).toBe('signedIn');
    expect(store.getState().auth.termsAccepted).toBe(false);
    store.dispatch(termsAccepted());
    expect(store.getState().auth.termsAccepted).toBe(true);
    store.dispatch(accountNamed({ displayName: 'Asha', email: 'asha@medmate.in' }));
    expect(store.getState().auth.session?.account.displayName).toBe('Asha');
    expect(store.getState().auth.session?.account.email).toBe('asha@medmate.in');
    expect(await sessionStore.read()).toMatchObject({ accessToken: 'access' });
    expect(selectAccountPhone(store.getState())).toBe('+919876543210');
  });

  it('stays on the code when verification fails', async () => {
    const { store } = harness({
      verifyOtp: jest.fn(async () => {
        throw new ApiError(401, 'Unauthorized', 'Code was not accepted');
      }),
    });
    store.dispatch(phoneChanged('9876543210'));
    await store.dispatch(verifyOtp('123456'));
    expect(store.getState().auth.challenge).toBe('codeSent');
    expect(store.getState().auth.error).toBe('Code was not accepted');
  });

  it('restores a saved session and drops it when the server refuses refresh', async () => {
    const saved = sessionFixture('old');
    const next = sessionFixture('new');
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(saved);
    const authApi = idleAuthApi({ refresh: jest.fn(async () => next) });
    const store = createAppStore(testExtra(authApi, sessionStore));
    await store.dispatch(restoreSession());
    expect(store.getState().auth.session?.accessToken).toBe('new');
    expect(store.getState().auth.termsAccepted).toBe(true);
    expect(await sessionStore.read()).toMatchObject({ accessToken: 'new' });

    const empty = harness();
    await empty.store.dispatch(restoreSession());
    expect(empty.store.getState().auth.status).toBe('signedOut');
    expect(empty.store.getState().auth.termsAccepted).toBe(false);
    expect(selectAccountPhone(empty.store.getState())).toBe('');

    const stale = createMemorySessionStore();
    await stale.write(saved);
    const rejected = createAppStore(
      testExtra(
        idleAuthApi({
          refresh: jest.fn(async () => {
            throw new ApiError(401, 'Unauthorized', 'Session was not accepted');
          }),
        }),
        stale,
      ),
    );
    await rejected.dispatch(restoreSession());
    expect(rejected.getState().auth.status).toBe('signedOut');
    expect(await stale.read()).toBeNull();

    const offlineStore = createMemorySessionStore();
    await offlineStore.write(saved);
    const offline = createAppStore(
      testExtra(
        idleAuthApi({
          refresh: jest.fn(async () => {
            throw new ApiError(0, 'Network', 'offline');
          }),
        }),
        offlineStore,
      ),
    );
    await offline.dispatch(restoreSession());
    expect(offline.getState().auth.status).toBe('unknown');
    expect(offline.getState().auth.session).toBeNull();
    expect(await offlineStore.read()).toMatchObject({ accessToken: 'old' });

    const droppedStore = createMemorySessionStore();
    await droppedStore.write(saved);
    const dropped = createAppStore(
      testExtra(
        idleAuthApi({
          refresh: jest.fn(async () => {
            throw new Error('offline');
          }),
        }),
        droppedStore,
      ),
    );
    await dropped.dispatch(restoreSession());
    expect(dropped.getState().auth.status).toBe('unknown');
    expect(await droppedStore.read()).toMatchObject({ accessToken: 'old' });

    const broken: SessionStore = {
      read: jest.fn(async () => {
        throw new Error('disk');
      }),
      write: jest.fn(async () => undefined),
      clear: jest.fn(async () => undefined),
    };
    const unreadable = createAppStore(testExtra(idleAuthApi(), broken));
    await unreadable.dispatch(restoreSession());
    expect(broken.clear).toHaveBeenCalled();
    expect(unreadable.getState().auth.status).toBe('signedOut');
  });

  it('signs out locally when the server accepts or rejects the refresh token', async () => {
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(sessionFixture());
    const authApi = idleAuthApi();
    const extra = testExtra(authApi, sessionStore);
    const store = createAppStore(extra, signedInState());
    await store.dispatch(signOut());
    expect(authApi.signOut).toHaveBeenCalledWith('refresh');
    expect(extra.doseAlarms.cancelAll).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('signedOut');
    expect(store.getState().auth.termsAccepted).toBe(false);
    expect(await sessionStore.read()).toBeNull();

    const failingStore = createMemorySessionStore();
    const failing = createAppStore(
      testExtra(
        idleAuthApi({
          signOut: jest.fn(async () => {
            throw new Error('offline');
          }),
        }),
        failingStore,
      ),
      signedInState(),
    );
    await failing.dispatch(signOut());
    expect(failing.getState().auth.status).toBe('signedOut');

    const { store: bare } = harness();
    expect(bare.getState().auth).toEqual(initialAuthState);
    await bare.dispatch(signOut());
    expect(bare.getState().auth.status).toBe('signedOut');
  });

  it('refreshes a signed-in session and keeps it when the server cannot be reached', async () => {
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(sessionFixture());
    const authApi = idleAuthApi({ refresh: jest.fn(async () => sessionFixture('new')) });
    const store = createAppStore(testExtra(authApi, sessionStore), signedInState());
    await store.dispatch(refreshSession());
    expect(authApi.refresh).toHaveBeenCalledWith('refresh');
    expect(store.getState().auth.session?.accessToken).toBe('new');
    expect(store.getState().auth.status).toBe('signedIn');
    expect(await sessionStore.read()).toMatchObject({ accessToken: 'new' });

    const unreachable = idleAuthApi({
      refresh: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const offline = createAppStore(
      testExtra(unreachable, createMemorySessionStore()),
      signedInState(),
    );
    await offline.dispatch(refreshSession());
    expect(offline.getState().auth.session?.accessToken).toBe('access');

    const unavailable = idleAuthApi({
      refresh: jest.fn(async () => {
        throw new ApiError(503, 'Unavailable', 'Try again');
      }),
    });
    const busy = createAppStore(
      testExtra(unavailable, createMemorySessionStore()),
      signedInState(),
    );
    await busy.dispatch(refreshSession());
    expect(busy.getState().auth.status).toBe('signedIn');
    expect(busy.getState().auth.session?.accessToken).toBe('access');
  });

  it('signs out when a refresh is refused and ignores a refresh that no longer applies', async () => {
    const sessionStore = createMemorySessionStore();
    await sessionStore.write(sessionFixture());
    const refused = createAppStore(
      testExtra(
        idleAuthApi({
          refresh: jest.fn(async () => {
            throw new ApiError(401, 'Unauthorized', 'Session was not accepted');
          }),
        }),
        sessionStore,
      ),
      signedInState(),
    );
    await refused.dispatch(refreshSession());
    expect(refused.getState().auth.status).toBe('signedOut');
    expect(refused.getState().auth.termsAccepted).toBe(false);
    expect(await sessionStore.read()).toBeNull();

    let release: (session: ReturnType<typeof sessionFixture>) => void = () => undefined;
    const held = idleAuthApi({
      refresh: jest.fn(
        () =>
          new Promise<ReturnType<typeof sessionFixture>>((resolve) => {
            release = resolve;
          }),
      ),
    });
    const overlapping = createAppStore(
      testExtra(held, createMemorySessionStore()),
      signedInState(),
    );
    const first = overlapping.dispatch(refreshSession());
    const second = overlapping.dispatch(refreshSession());
    expect(held.refresh).toHaveBeenCalledTimes(1);
    release(sessionFixture('second'));
    await first;
    await second;
    expect(overlapping.getState().auth.session?.accessToken).toBe('second');

    const { store, authApi } = harness();
    await store.dispatch(refreshSession());
    expect(authApi.refresh).not.toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('unknown');

    const base = signedInState();
    const missingApi = idleAuthApi();
    const missing = createAppStore(testExtra(missingApi, createMemorySessionStore()), {
      ...base,
      auth: { ...base.auth, session: null },
    });
    await missing.dispatch(refreshSession());
    expect(missingApi.refresh).not.toHaveBeenCalled();
    expect(missing.getState().auth.status).toBe('signedIn');

    const stale = createMemorySessionStore();
    const ignored = createAppStore(testExtra(idleAuthApi(), stale));
    await ignored.dispatch(refreshSession.fulfilled(sessionFixture('other'), 'request', undefined));
    expect(ignored.getState().auth.session).toBeNull();
    expect(await stale.read()).toBeNull();
    await ignored.dispatch(refreshSession.fulfilled(null, 'request', undefined));
    expect(ignored.getState().auth.status).toBe('unknown');

    const signedIn = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedInState(),
    );
    signedIn.dispatch(sessionRenewed(sessionFixture('renewed')));
    expect(signedIn.getState().auth.session?.accessToken).toBe('renewed');
    signedIn.dispatch(sessionDropped());
    expect(signedIn.getState().auth.session).toBeNull();
    signedIn.dispatch(sessionRenewed(sessionFixture('again')));
    signedIn.dispatch(sessionDropped());
    expect(signedIn.getState().auth.status).toBe('signedOut');
  });
});
