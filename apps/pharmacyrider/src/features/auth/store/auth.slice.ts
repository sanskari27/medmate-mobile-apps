import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { ApiError, errorDetail } from '../../../services/api/problem';
import type { SessionStore } from '../../../services/storage/session-store';
import { OTP_LENGTH } from '../constants';
import type { AuthApi } from '../api/auth.api';
import type { OtpMode, Session } from '../types/auth';
import { pinModeMessage } from '../utils/copy';
import { isIndianMobile, nationalDigits, toE164 } from '../utils/phone';

export type AppExtra = {
  authApi: AuthApi;
  sessionStore: SessionStore;
};

type Challenge = 'idle' | 'sending' | 'codeSent' | 'verifying';
type Status = 'unknown' | 'signedOut' | 'signedIn';

export type AuthState = {
  status: Status;
  session: Session | null;
  phone: string;
  challenge: Challenge;
  error: string | null;
};

type SendResult = {
  mode: OtpMode;
  phone: string;
};

type RequestFailure = {
  message: string;
  phone: string;
};

type ThunkConfig = {
  state: { auth: AuthState };
  extra: AppExtra;
  rejectValue: RequestFailure;
};

export const initialAuthState: AuthState = {
  status: 'unknown',
  session: null,
  phone: '',
  challenge: 'idle',
  error: null,
};

export const sendOtp = createAsyncThunk<SendResult, void, ThunkConfig>(
  'auth/sendOtp',
  async (_argument, api) => {
    const digits = api.getState().auth.phone;
    if (!isIndianMobile(digits)) {
      return api.rejectWithValue({ message: 'Enter an Indian mobile number', phone: digits });
    }
    try {
      const mode = await api.extra.authApi.sendOtp(toE164(digits));
      return { mode, phone: digits };
    } catch (error) {
      return api.rejectWithValue({ message: errorDetail(error), phone: digits });
    }
  },
);

export const verifyOtp = createAsyncThunk<Session, string, ThunkConfig>(
  'auth/verifyOtp',
  async (code, api) => {
    const digits = api.getState().auth.phone;
    if (code.length !== OTP_LENGTH) {
      return api.rejectWithValue({ message: 'Enter the 6-digit code', phone: digits });
    }
    if (!isIndianMobile(digits)) {
      return api.rejectWithValue({ message: 'Enter an Indian mobile number', phone: digits });
    }
    try {
      const session = await api.extra.authApi.verifyOtp(toE164(digits), code);
      await api.extra.sessionStore.write(session);
      return session;
    } catch (error) {
      return api.rejectWithValue({ message: errorDetail(error), phone: digits });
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
      const session = await api.extra.authApi.refresh(saved.refreshToken);
      await api.extra.sessionStore.write(session);
      return session;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await api.extra.sessionStore.clear();
        return null;
      }
      throw error;
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    phoneChanged(state, action: PayloadAction<string>) {
      state.phone = nationalDigits(action.payload);
      state.error = null;
      state.challenge = 'idle';
    },
    challengeReset(state) {
      state.challenge = 'idle';
      state.error = null;
    },
    sessionRenewed(state, action: PayloadAction<Session>) {
      if (state.status !== 'signedIn') return;
      state.session = action.payload;
      state.error = null;
    },
    sessionDropped(state) {
      if (state.status !== 'signedIn') return;
      state.status = 'signedOut';
      state.session = null;
      state.challenge = 'idle';
      state.error = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(sendOtp.pending, (state) => {
        state.challenge = 'sending';
        state.error = null;
      })
      .addCase(sendOtp.fulfilled, (state, action) => {
        if (action.payload.phone !== state.phone) return;
        if (action.payload.mode === 'otp') {
          state.challenge = 'codeSent';
          state.error = null;
          return;
        }
        state.challenge = 'idle';
        state.error = pinModeMessage;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        const failure = action.payload;
        if (failure && failure.phone !== state.phone) return;
        state.challenge = 'idle';
        state.error = failure ? failure.message : 'Something went wrong';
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
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.challenge = 'codeSent';
        state.error = action.payload ? action.payload.message : 'Something went wrong';
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.challenge = 'idle';
        state.error = null;
        if (action.payload) {
          state.status = 'signedIn';
          state.session = action.payload;
          return;
        }
        state.status = 'signedOut';
        state.session = null;
      });
  },
});

export const { phoneChanged, challengeReset, sessionRenewed, sessionDropped } = authSlice.actions;
export const authReducer = authSlice.reducer;
