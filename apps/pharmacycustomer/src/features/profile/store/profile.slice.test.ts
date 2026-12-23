import { ApiError } from '../../../services/api/problem';
import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import {
  idleAuthApi,
  idleHomeApi,
  idlePrivacy,
  idleProfileApi,
  signedInState,
  signedOutState,
  testExtra,
} from '../../../../test/render';
import { sessionFixture } from '../../../../test/session-fixture';
import { signOut, verifyOtp } from '../../auth/store/auth.slice';
import type { ProfileInput } from '../types/profile';
import {
  deleteProfile,
  loadPrivacy,
  loadProfile,
  loadReferral,
  registerInterest,
  saveCustomerName,
  savePrivacy,
  saveProfile,
} from './profile.slice';

const input: ProfileInput = {
  displayName: 'Asha',
  email: null,
  birthday: null,
  gender: null,
  bloodGroup: null,
  allergies: [],
  allergyNote: null,
  emergencyName: null,
  emergencyPhone: null,
};

function harness(profileApi = idleProfileApi(), signedIn = true) {
  const store = createAppStore(
    testExtra(
      idleAuthApi(),
      createMemorySessionStore(),
      undefined,
      undefined,
      undefined,
      profileApi,
    ),
    signedIn ? signedInState() : signedOutState(),
  );
  return { store, profileApi };
}

describe('profile slice', () => {
  it('requires a session', async () => {
    const { store } = harness(idleProfileApi(), false);
    await store.dispatch(loadProfile());
    expect(store.getState().profile.status).toBe('failed');
    expect(store.getState().profile.error).toBe('Sign in is required');
    await store.dispatch(saveProfile(input));
    expect(saveCustomerName.rejected.match(await store.dispatch(saveCustomerName('Asha')))).toBe(
      true,
    );
    await store.dispatch(deleteProfile());
    await store.dispatch(loadReferral());
    await store.dispatch(
      registerInterest({ pharmacyName: 'Sri Sai', area: 'Jayanagar', phone: '9845012345' }),
    );
    await store.dispatch(loadPrivacy());
    await store.dispatch(savePrivacy(idlePrivacy));
    expect(store.getState().profile.privacyStatus).toBe('failed');
    expect(store.getState().profile.saveError).toBe('Sign in is required');
    expect(store.getState().profile.referralCode).toBeNull();
    expect(store.getState().profile.interestStatus).toBe('failed');
  });

  it('loads, saves, and clears the profile', async () => {
    const saved = { ...input, displayName: 'Asha Rao', email: 'asha@medmate.in' };
    const profileApi = idleProfileApi({
      save: jest.fn(async () => saved),
      registerInterest: jest.fn(async () => 'interest-1'),
    });
    const { store } = harness(profileApi);
    await store.dispatch(loadProfile());
    expect(store.getState().profile.status).toBe('ready');
    await store.dispatch(saveProfile(saved));
    expect(store.getState().profile.profile).toEqual(saved);
    expect(store.getState().auth.session?.account.displayName).toBe('Asha Rao');
    expect(store.getState().auth.session?.account.email).toBe('asha@medmate.in');
    await store.dispatch(loadReferral());
    expect(store.getState().profile.referralCode).toBe('ABCD2345');
    await store.dispatch(loadPrivacy());
    expect(store.getState().profile.privacy).toEqual(idlePrivacy);
    await store.dispatch(
      savePrivacy({ ...idlePrivacy, consents: { ...idlePrivacy.consents, offers: true } }),
    );
    expect(store.getState().profile.privacy?.consents.offers).toBe(true);
    await store.dispatch(
      registerInterest({ pharmacyName: 'Sri Sai', area: 'Jayanagar', phone: '9845012345' }),
    );
    expect(store.getState().profile.interestStatus).toBe('ready');
    await store.dispatch(deleteProfile());
    expect(profileApi.remove).toHaveBeenCalledWith('access');
    expect(store.getState().auth.status).toBe('signedOut');
    expect(store.getState().profile.status).toBe('idle');
  });

  it('keeps the failure when the server refuses', async () => {
    const profileApi = idleProfileApi({
      read: jest.fn(async () => {
        throw new ApiError(500, 'Error', 'Profile could not be loaded');
      }),
      save: jest.fn(async () => {
        throw 'down';
      }),
      remove: jest.fn(async () => {
        throw new Error('');
      }),
      registerInterest: jest.fn(async () => {
        throw new ApiError(400, 'Invalid', 'Pharmacy name is required');
      }),
      readPrivacy: jest.fn(async () => {
        throw new ApiError(500, 'Error', 'Privacy could not be loaded');
      }),
      savePrivacy: jest.fn(async () => {
        throw 'down';
      }),
    });
    const { store } = harness(profileApi);
    await store.dispatch(loadProfile());
    expect(store.getState().profile.error).toBe('Profile could not be loaded');
    await store.dispatch(saveProfile(input));
    expect(store.getState().profile.saveError).toBe('Something went wrong');
    await store.dispatch(deleteProfile());
    expect(store.getState().profile.saveError).toBe('Something went wrong');
    await store.dispatch(
      registerInterest({ pharmacyName: 'Sri Sai', area: 'Jayanagar', phone: '9845012345' }),
    );
    expect(store.getState().profile.interestError).toBe('Pharmacy name is required');
    await store.dispatch(loadPrivacy());
    expect(store.getState().profile.privacyError).toBe('Privacy could not be loaded');
    await store.dispatch(savePrivacy(idlePrivacy));
    expect(store.getState().profile.privacyError).toBe('Something went wrong');
    store.dispatch(loadPrivacy.rejected(null, 'req', undefined));
    store.dispatch(savePrivacy.rejected(null, 'req', idlePrivacy));
    expect(store.getState().profile.privacyError).toBe('Something went wrong');
    const refused = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        idleHomeApi({
          readWallet: jest.fn(async () => {
            throw new Error('wallet');
          }),
        }),
      ),
      signedInState(),
    );
    await refused.dispatch(loadReferral());
    expect(refused.getState().profile.referralCode).toBeNull();
    store.dispatch(loadProfile.rejected(null, 'req', undefined));
    expect(store.getState().profile.error).toBe('Something went wrong');
    store.dispatch(saveProfile.rejected(null, 'req', input));
    store.dispatch(deleteProfile.rejected(null, 'req', undefined));
    store.dispatch(
      registerInterest.rejected(null, 'req', { pharmacyName: 'A', area: 'B', phone: '9845012345' }),
    );
    store.dispatch(verifyOtp.fulfilled(sessionFixture(), 'req', '123456'));
    expect(store.getState().profile.profile).toBeNull();
    store.dispatch(signOut.fulfilled(undefined, 'req', undefined));
    expect(store.getState().profile.referralCode).toBeNull();
  });

  it('turns a consent on before the save returns and ignores a stale load', async () => {
    let finishLoad: (value: typeof idlePrivacy) => void = () => undefined;
    const profileApi = idleProfileApi({
      readPrivacy: jest.fn(
        () =>
          new Promise((resolve) => {
            finishLoad = resolve;
          }),
      ),
      savePrivacy: jest.fn(async (_token, settings) => settings),
    });
    const { store } = harness(profileApi);
    const loading = store.dispatch(loadPrivacy());
    const next = { ...idlePrivacy, consents: { ...idlePrivacy.consents, offers: true } };
    const saving = store.dispatch(savePrivacy(next));
    expect(store.getState().profile.privacy?.consents.offers).toBe(true);
    finishLoad(idlePrivacy);
    await loading;
    expect(store.getState().profile.privacy?.consents.offers).toBe(true);
    await saving;
    expect(store.getState().profile.privacyConfirmed?.consents.offers).toBe(true);
  });
});
