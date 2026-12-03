import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { errorDetail } from '../../../services/api/problem';
import { OTP_LENGTH } from '../constants';
import type { AuthApi } from '../api/auth.api';
import type { OtpMode, Session } from '../types/auth';
import { pinModeMessage } from '../utils/copy';
import { isIndianMobile, nationalDigits, toE164 } from '../utils/phone';

export type AppExtra = {
  authApi: AuthApi;
};

type Challenge = 'idle' | 'sending' | 'codeSent' | 'verifying';
type Status = 'signedOut' | 'signedIn';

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
  status: 'signedOut',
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
      return await api.extra.authApi.verifyOtp(toE164(digits), code);
    } catch (error) {
      return api.rejectWithValue({ message: errorDetail(error), phone: digits });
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
      });
  },
});

export const { phoneChanged, challengeReset } = authSlice.actions;
export const authReducer = authSlice.reducer;
