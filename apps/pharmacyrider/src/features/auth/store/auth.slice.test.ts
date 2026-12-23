import { ApiError } from '../../../services/api/problem';
import {
  createMemorySessionStore,
  type SessionStore,
} from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import { pinModeMessage } from '../utils/copy';
import type { AuthApi } from '../api/auth.api';
import {
  challengeReset,
  phoneChanged,
  restoreSession,
  sendOtp,
  sessionDropped,
  sessionRenewed,
  verifyOtp,
} from './auth.slice';

function authApi(overrides: Partial<AuthApi> = {}): AuthApi {
  return {
    sendOtp: jest.fn(async () => 'otp' as const),
    verifyOtp: jest.fn(async () => sessionBody()),
    refresh: jest.fn(async () => sessionBody()),
    ...overrides,
  };
}

function appStore(api: AuthApi, sessionStore: SessionStore = createMemorySessionStore()) {
  return { store: createAppStore({ authApi: api, sessionStore }), sessionStore };
}

function sessionBody() {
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

describe('auth slice', () => {
  it('sends a code for an Indian mobile and ignores a late reply for another number', async () => {
    let release: (mode: 'otp') => void = () => undefined;
    const api = authApi({
      sendOtp: jest.fn(
        () =>
          new Promise<'otp'>((resolve) => {
            release = resolve;
          }),
      ),
    });
    const { store } = appStore(api);

    await store.dispatch(sendOtp());
    expect(api.sendOtp).not.toHaveBeenCalled();
    expect(store.getState().auth.error).toBe('Enter an Indian mobile number');

    store.dispatch(phoneChanged('98ab76543210999'));
    expect(store.getState().auth.phone).toBe('9876543210');
    expect(store.getState().auth.error).toBeNull();

    const pending = store.dispatch(sendOtp());
    expect(store.getState().auth.challenge).toBe('sending');
    store.dispatch(phoneChanged('9876543211'));
    release('otp');
    await pending;
    expect(api.sendOtp).toHaveBeenCalledWith('+919876543210');
    expect(store.getState().auth.phone).toBe('9876543211');
    expect(store.getState().auth.challenge).toBe('idle');
    expect(store.getState().auth.error).toBeNull();

    jest.mocked(api.sendOtp).mockResolvedValue('otp');
    await store.dispatch(sendOtp());
    expect(store.getState().auth.challenge).toBe('codeSent');
  });

  it('keeps the rider on the number when the server asks for a PIN or rejects the send', async () => {
    const { store: pin } = appStore(authApi({ sendOtp: jest.fn(async () => 'pin' as const) }));
    pin.dispatch(phoneChanged('9876543210'));
    await pin.dispatch(sendOtp());
    expect(pin.getState().auth.error).toBe(pinModeMessage);
    expect(pin.getState().auth.challenge).toBe('idle');

    let rejectSend: (error: Error) => void = () => undefined;
    const failing = authApi({
      sendOtp: jest.fn(
        () =>
          new Promise<never>((_resolve, reject) => {
            rejectSend = reject;
          }),
      ),
    });
    const { store: failed } = appStore(failing);
    failed.dispatch(phoneChanged('9876543210'));
    const pending = failed.dispatch(sendOtp());
    failed.dispatch(phoneChanged('9876543211'));
    rejectSend(new ApiError(503, 'OTP unavailable', 'OTP could not be sent'));
    await pending;
    expect(failed.getState().auth.error).toBeNull();
    expect(failed.getState().auth.phone).toBe('9876543211');

    failed.dispatch(phoneChanged('9876543210'));
    const { store: refused } = appStore(
      authApi({
        sendOtp: jest.fn(async () => {
          throw new ApiError(503, 'OTP unavailable', 'OTP could not be sent');
        }),
      }),
    );
    refused.dispatch(phoneChanged('9876543210'));
    await refused.dispatch(sendOtp());
    expect(refused.getState().auth.error).toBe('OTP could not be sent');
    refused.dispatch(sendOtp.rejected(null, 'request', undefined));
    expect(refused.getState().auth.error).toBe('Something went wrong');
  });

  it('verifies a 6-digit code and returns to the code when it is refused', async () => {
    const { store, api, saved } = signedOut();
    await store.dispatch(verifyOtp('12'));
    expect(api.verifyOtp).not.toHaveBeenCalled();
    expect(store.getState().auth.error).toBe('Enter the 6-digit code');

    store.dispatch(phoneChanged('123'));
    await store.dispatch(verifyOtp('123456'));
    expect(api.verifyOtp).not.toHaveBeenCalled();

    store.dispatch(phoneChanged('9876543210'));
    await store.dispatch(verifyOtp('123456'));
    expect(api.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456');
    expect(store.getState().auth.status).toBe('signedIn');
    expect(store.getState().auth.session?.accessToken).toBe('access');
    expect(await saved.read()).toMatchObject({ accessToken: 'access' });

    const { store: refused } = appStore(
      authApi({
        verifyOtp: jest.fn(async () => {
          throw new ApiError(401, 'Unauthorized', 'Code was not accepted');
        }),
      }),
    );
    refused.dispatch(phoneChanged('9876543210'));
    await refused.dispatch(verifyOtp('123456'));
    expect(refused.getState().auth.challenge).toBe('codeSent');
    expect(refused.getState().auth.error).toBe('Code was not accepted');
    refused.dispatch(verifyOtp.rejected(null, 'request', '123456'));
    expect(refused.getState().auth.error).toBe('Something went wrong');
    refused.dispatch(challengeReset());
    expect(refused.getState().auth.challenge).toBe('idle');
    expect(refused.getState().auth.error).toBeNull();
  });

  it('restores a saved session and drops it when the server refuses refresh', async () => {
    const emptyApi = authApi();
    const empty = appStore(emptyApi);
    await empty.store.dispatch(restoreSession());
    expect(empty.store.getState().auth.status).toBe('signedOut');
    expect(emptyApi.refresh).not.toHaveBeenCalled();

    const saved = createMemorySessionStore();
    await saved.write(sessionBody());
    const next = sessionBody();
    next.accessToken = 'next';
    const restoredApi = authApi({ refresh: jest.fn(async () => next) });
    const restored = appStore(restoredApi, saved);
    await restored.store.dispatch(restoreSession());
    expect(restoredApi.refresh).toHaveBeenCalledWith('refresh');
    expect(restored.store.getState().auth.status).toBe('signedIn');
    expect(restored.store.getState().auth.session?.accessToken).toBe('next');
    expect(await saved.read()).toMatchObject({ accessToken: 'next' });

    const stale = createMemorySessionStore();
    await stale.write(sessionBody());
    const rejected = appStore(
      authApi({
        refresh: jest.fn(async () => {
          throw new ApiError(401, 'Unauthorized', 'Session was refused');
        }),
      }),
      stale,
    );
    await rejected.store.dispatch(restoreSession());
    expect(rejected.store.getState().auth.status).toBe('signedOut');
    expect(await stale.read()).toBeNull();

    const offlineStore = createMemorySessionStore();
    await offlineStore.write(sessionBody());
    const offline = appStore(
      authApi({
        refresh: jest.fn(async () => {
          throw new ApiError(0, 'Network', 'offline');
        }),
      }),
      offlineStore,
    );
    await offline.store.dispatch(restoreSession());
    expect(offline.store.getState().auth.status).toBe('unknown');
    expect(offline.store.getState().auth.session).toBeNull();
    expect(await offlineStore.read()).toMatchObject({ accessToken: 'access' });

    const droppedStore = createMemorySessionStore();
    await droppedStore.write(sessionBody());
    const dropped = appStore(
      authApi({
        refresh: jest.fn(async () => {
          throw new Error('offline');
        }),
      }),
      droppedStore,
    );
    await dropped.store.dispatch(restoreSession());
    expect(dropped.store.getState().auth.status).toBe('unknown');
    expect(await droppedStore.read()).toMatchObject({ accessToken: 'access' });

    const broken: SessionStore = {
      read: jest.fn(async () => {
        throw new Error('disk');
      }),
      write: jest.fn(async () => undefined),
      clear: jest.fn(async () => undefined),
    };
    const unreadable = appStore(authApi(), broken);
    await unreadable.store.dispatch(restoreSession());
    expect(broken.clear).toHaveBeenCalled();
    expect(unreadable.store.getState().auth.status).toBe('signedOut');
  });

  it('renews or drops only a signed-in session', async () => {
    const { store } = signedOut();
    const next = sessionBody();
    next.accessToken = 'renewed';
    store.dispatch(sessionRenewed(next));
    store.dispatch(sessionDropped());
    expect(store.getState().auth.session).toBeNull();

    store.dispatch(phoneChanged('9876543210'));
    await store.dispatch(verifyOtp('123456'));
    store.dispatch(sessionRenewed(next));
    expect(store.getState().auth.session?.accessToken).toBe('renewed');
    expect(store.getState().auth.error).toBeNull();
    store.dispatch(sessionDropped());
    expect(store.getState().auth.status).toBe('signedOut');
    expect(store.getState().auth.session).toBeNull();
    expect(store.getState().auth.challenge).toBe('idle');
  });
});

function signedOut() {
  const api = authApi();
  const saved = createMemorySessionStore();
  const { store } = appStore(api, saved);
  return { store, api, saved };
}
