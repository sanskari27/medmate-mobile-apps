import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { errorDetail } from '../../../services/api/problem';
import {
  accountNamed,
  signOut,
  verifyOtp,
  type AppExtra,
  type AuthState,
} from '../../auth/store/auth.slice';
import type {
  CustomerProfile,
  PartnerInterest,
  PrivacySettings,
  ProfileInput,
} from '../types/profile';
import { draftFrom, profileInput } from '../utils/profile';

export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'failed';

export type ProfileState = {
  status: ProfileStatus;
  profile: CustomerProfile | null;
  error: string | null;
  saving: boolean;
  saveError: string | null;
  interestStatus: ProfileStatus;
  interestError: string | null;
  referralCode: string | null;
  privacy: PrivacySettings | null;
  privacyConfirmed: PrivacySettings | null;
  privacyGeneration: number;
  privacyStatus: ProfileStatus;
  privacyError: string | null;
};

type ThunkConfig = {
  state: { auth: AuthState; profile: ProfileState };
  extra: AppExtra;
  rejectValue: string;
};

export const initialProfileState: ProfileState = {
  status: 'idle',
  profile: null,
  error: null,
  saving: false,
  saveError: null,
  interestStatus: 'idle',
  interestError: null,
  referralCode: null,
  privacy: null,
  privacyConfirmed: null,
  privacyGeneration: 0,
  privacyStatus: 'idle',
  privacyError: null,
};

export const loadProfile = createAsyncThunk<CustomerProfile, void, ThunkConfig>(
  'profile/load',
  async (_unused, api) => {
    try {
      return await api.extra.profileApi.read(accessToken(api));
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const saveProfile = createAsyncThunk<CustomerProfile, ProfileInput, ThunkConfig>(
  'profile/save',
  async (input, api) => {
    try {
      const saved = await api.extra.profileApi.save(accessToken(api), input);
      api.dispatch(accountNamed({ displayName: saved.displayName, email: saved.email }));
      return saved;
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

/** Saves replace the whole profile, so this reads it first and changes only the name. */
export const saveCustomerName = createAsyncThunk<CustomerProfile, string, ThunkConfig>(
  'profile/name',
  async (displayName, api) => {
    try {
      const token = accessToken(api);
      const current = await api.extra.profileApi.read(token);
      const saved = await api.extra.profileApi.save(
        token,
        profileInput({ ...draftFrom(current), displayName }),
      );
      api.dispatch(accountNamed({ displayName: saved.displayName, email: saved.email }));
      return saved;
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const deleteProfile = createAsyncThunk<void, void, ThunkConfig>(
  'profile/delete',
  async (_unused, api) => {
    try {
      await api.extra.profileApi.remove(accessToken(api));
      await api.dispatch(signOut());
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const loadReferral = createAsyncThunk<string, void, ThunkConfig>(
  'profile/referral',
  async (_unused, api) => {
    try {
      const wallet = await api.extra.homeApi.readWallet(accessToken(api));
      return wallet.referralCode;
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const loadPrivacy = createAsyncThunk<
  { settings: PrivacySettings; generation: number },
  void,
  ThunkConfig
>('profile/privacy/load', async (_unused, api) => {
  try {
    const generation = api.getState().profile.privacyGeneration;
    const settings = await api.extra.profileApi.readPrivacy(accessToken(api));
    return { settings, generation };
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const savePrivacy = createAsyncThunk<PrivacySettings, PrivacySettings, ThunkConfig>(
  'profile/privacy/save',
  async (settings, api) => {
    try {
      return await api.extra.profileApi.savePrivacy(accessToken(api), settings);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const registerInterest = createAsyncThunk<string, PartnerInterest, ThunkConfig>(
  'profile/interest',
  async (interest, api) => {
    try {
      return await api.extra.profileApi.registerInterest(accessToken(api), interest);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

function accessToken(api: { getState(): ThunkConfig['state'] }): string {
  const session = api.getState().auth.session;
  if (session === null) throw new Error('Sign in is required');
  return session.accessToken;
}

const profileSlice = createSlice({
  name: 'profile',
  initialState: initialProfileState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProfile.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.status = 'ready';
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(loadProfile.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Something went wrong';
      })
      .addCase(saveProfile.pending, (state) => {
        state.saving = true;
        state.saveError = null;
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.saving = false;
        state.profile = action.payload;
        state.saveError = null;
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.saving = false;
        state.saveError = action.payload ?? 'Something went wrong';
      })
      .addCase(saveCustomerName.fulfilled, (state, action) => {
        state.status = 'ready';
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(deleteProfile.rejected, (state, action) => {
        state.saveError = action.payload ?? 'Something went wrong';
      })
      .addCase(loadReferral.fulfilled, (state, action) => {
        state.referralCode = action.payload;
      })
      .addCase(loadReferral.rejected, (state) => {
        state.referralCode = null;
      })
      .addCase(registerInterest.pending, (state) => {
        state.interestStatus = 'loading';
        state.interestError = null;
      })
      .addCase(registerInterest.fulfilled, (state) => {
        state.interestStatus = 'ready';
        state.interestError = null;
      })
      .addCase(registerInterest.rejected, (state, action) => {
        state.interestStatus = 'failed';
        state.interestError = action.payload ?? 'Something went wrong';
      })
      .addCase(loadPrivacy.pending, (state) => {
        state.privacyStatus = 'loading';
        state.privacyError = null;
      })
      .addCase(loadPrivacy.fulfilled, (state, action) => {
        if (action.payload.generation !== state.privacyGeneration) return;
        state.privacyStatus = 'ready';
        state.privacy = action.payload.settings;
        state.privacyConfirmed = action.payload.settings;
        state.privacyError = null;
      })
      .addCase(loadPrivacy.rejected, (state, action) => {
        state.privacyStatus = 'failed';
        state.privacyError = action.payload ?? 'Something went wrong';
      })
      .addCase(savePrivacy.pending, (state, action) => {
        state.privacyStatus = 'loading';
        state.privacyError = null;
        state.privacyGeneration += 1;
        state.privacy = action.meta.arg;
      })
      .addCase(savePrivacy.fulfilled, (state, action) => {
        state.privacyStatus = 'ready';
        state.privacy = action.payload;
        state.privacyConfirmed = action.payload;
        state.privacyError = null;
      })
      .addCase(savePrivacy.rejected, (state, action) => {
        state.privacyStatus = 'failed';
        state.privacy = state.privacyConfirmed;
        state.privacyError = action.payload ?? 'Something went wrong';
      })
      .addCase(verifyOtp.fulfilled, () => initialProfileState)
      .addCase(signOut.fulfilled, () => initialProfileState);
  },
});

export const profileReducer = profileSlice.reducer;
