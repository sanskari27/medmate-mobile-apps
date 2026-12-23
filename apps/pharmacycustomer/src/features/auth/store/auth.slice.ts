import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { ApiError, errorDetail } from '../../../services/api/problem';
import {
  noteCleared,
  noteRenewed,
  singleFlightRefresh,
} from '../../../services/api/session-bridge';
import type { SessionStore } from '../../../services/storage/session-store';
import type { Session } from '../../../types/session';
import { OTP_LENGTH } from '../../../constants/auth';
import { isIndianMobile, nationalDigits, toE164 } from '../../../utils/phone';
import type { AddressApi } from '../../address/api/address.api';
import type { CareApi } from '../../care/api/care.api';
import type { HomeApi } from '../../home/api/home.api';
import type { ProfileApi } from '../../profile/api/profile.api';
import type { DoseAlarmService } from '../../../services/notifications';
import { customerPushSession } from '../../../services/push/session';
import type { AuthApi } from '../api/auth.api';
import { pinModeMessage } from '../utils/copy';
import type { OtpMode } from '../types/auth';

export type AppExtra = {
  authApi: AuthApi;
  addressApi: AddressApi;
  homeApi: HomeApi;
  careApi: CareApi;
  profileApi: ProfileApi;
  sessionStore: SessionStore;
  doseAlarms: DoseAlarmService;
};

type Challenge = 'idle' | 'sending' | 'codeSent' | 'verifying';
type Status = 'unknown' | 'signedOut' | 'signedIn';

export type AuthState = {
  status: Status;
  session: Session | null;
  phone: string;
  challenge: Challenge;
  error: string | null;
  /** Set after the shopper accepts terms. A restored session counts as accepted. */
  termsAccepted: boolean;
};

type ThunkConfig = {
  state: { auth: AuthState };
  extra: AppExtra;
  rejectValue: string;
};

export const initialAuthState: AuthState = {
  status: 'unknown',
  session: null,
  phone: '',
  challenge: 'idle',
  error: null,
  termsAccepted: false,
};

export const sendOtp = createAsyncThunk<OtpMode, void, ThunkConfig>(
  'auth/sendOtp',
  async (_argument, api) => {
    const digits = api.getState().auth.phone;
    if (!isIndianMobile(digits)) return api.rejectWithValue('Enter an Indian mobile number');
    try {
      return await api.extra.authApi.sendOtp(toE164(digits));
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const verifyOtp = createAsyncThunk<Session, string, ThunkConfig>(
  'auth/verifyOtp',
  async (code, api) => {
    if (code.length !== OTP_LENGTH) return api.rejectWithValue('Enter the 6-digit code');
    const digits = api.getState().auth.phone;
    if (!isIndianMobile(digits)) return api.rejectWithValue('Enter an Indian mobile number');
    try {
      return await api.extra.authApi.verifyOtp(toE164(digits), code);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const restoreSession = createAsyncThunk<Session | null, void, ThunkConfig>(
  'auth/restoreSession',
  async (_argument, api) => {
    let saved: Session | null;
    try {
      saved = await api.extra.sessionStore.read();
    } catch {
      await api.extra.sessionStore.clear();
      return null;
    }
    if (!saved) return null;
    try {
      return await api.extra.authApi.refresh(saved.refreshToken);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await api.extra.sessionStore.clear();
        return null;
      }
      throw error;
    }
  },
);

let refreshInFlight = false;

export const refreshSession = createAsyncThunk<Session | null, void, ThunkConfig>(
  'auth/refreshSession',
  async (_argument, api) => {
    try {
      if (api.getState().auth.status !== 'signedIn') return api.rejectWithValue('inactive');
      const refreshToken = api.getState().auth.session?.refreshToken;
      if (!refreshToken) return api.rejectWithValue('inactive');
      try {
        const session = await singleFlightRefresh(refreshToken, (token) =>
          api.extra.authApi.refresh(token),
        );
        noteRenewed(session);
        return session;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          noteCleared();
          await api.extra.sessionStore.clear();
          return null;
        }
        return api.rejectWithValue(errorDetail(error));
      }
    } finally {
      refreshInFlight = false;
    }
  },
  {
    condition: () => {
      if (refreshInFlight) return false;
      refreshInFlight = true;
      return true;
    },
  },
);

export const signOut = createAsyncThunk<void, void, ThunkConfig>(
  'auth/signOut',
  async (_argument, api) => {
    const token = api.getState().auth.session?.refreshToken;
    if (token) {
      try {
        await api.extra.authApi.signOut(token);
      } catch {
        // Drop the local session even when the server is unreachable.
      }
    }
    await api.extra.doseAlarms.cancelAll();
    const accessToken = api.getState().auth.session?.accessToken;
    if (accessToken) {
      try {
        await customerPushSession().unregister(accessToken);
      } catch {
        // Sign-out still clears the session when the token delete fails.
      }
    }
    await api.extra.sessionStore.clear();
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    phoneChanged(state, action: PayloadAction<string>) {
      state.phone = nationalDigits(action.payload);
      state.error = null;
    },
    challengeReset(state) {
      state.challenge = 'idle';
      state.error = null;
    },
    termsAccepted(state) {
      state.termsAccepted = true;
    },
    accountNamed(state, action: PayloadAction<{ displayName: string; email: string | null }>) {
      if (state.session === null) return;
      state.session.account.displayName = action.payload.displayName;
      state.session.account.email = action.payload.email;
    },
    sessionRenewed(state, action: PayloadAction<Session>) {
      if (state.status !== 'signedIn') return;
      state.session = action.payload;
      state.error = null;
    },
    sessionDropped(state) {
      if (state.status !== 'signedIn') return;
      clearSession(state);
    },
  },
  extraReducers(builder) {
    builder
      .addCase(sendOtp.pending, (state) => {
        state.challenge = 'sending';
        state.error = null;
      })
      .addCase(sendOtp.fulfilled, (state, action) => {
        if (action.payload === 'otp') {
          state.challenge = 'codeSent';
          state.error = null;
          return;
        }
        state.challenge = 'idle';
        state.error = pinModeMessage;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        state.challenge = 'idle';
        state.error = rejectedDetail(action.payload);
      })
      .addCase(verifyOtp.pending, (state) => {
        state.challenge = 'verifying';
        state.error = null;
      })
      .addCase(verifyOtp.fulfilled, (state, action) => {
        state.status = 'signedIn';
        state.session = action.payload;
        state.challenge = 'idle';
        state.error = null;
        state.termsAccepted = false;
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.challenge = 'codeSent';
        state.error = rejectedDetail(action.payload);
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.challenge = 'idle';
        state.error = null;
        if (action.payload) {
          state.status = 'signedIn';
          state.session = action.payload;
          state.termsAccepted = true;
          return;
        }
        state.status = 'signedOut';
        state.session = null;
        state.termsAccepted = false;
      })
      .addCase(refreshSession.fulfilled, (state, action) => {
        if (state.status !== 'signedIn') return;
        if (action.payload) {
          state.session = action.payload;
          return;
        }
        clearSession(state);
      })
      .addCase(signOut.fulfilled, (state) => {
        clearSession(state);
      });
  },
});

function clearSession(state: AuthState) {
  state.status = 'signedOut';
  state.session = null;
  state.challenge = 'idle';
  state.error = null;
  state.termsAccepted = false;
}

function rejectedDetail(payload: string | undefined): string {
  if (payload) return payload;
  return 'Something went wrong';
}

export const {
  phoneChanged,
  challengeReset,
  termsAccepted,
  accountNamed,
  sessionRenewed,
  sessionDropped,
} = authSlice.actions;
export const authReducer = authSlice.reducer;
