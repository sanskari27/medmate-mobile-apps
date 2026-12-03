import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createMemorySessionStore } from '../../../../services/storage/session-store';
import { createAppStore } from '../../../../store/store';
import type { RootState } from '../../../../store/root.reducer';
import { ApiError } from '../../../../services/api/problem';
import type { AuthApi } from '../../api/auth.api';
import type { Session } from '../../types/auth';
import { otpHeadingAccent, otpHeadingLead, otpSafety } from '../../utils/copy';
import { OtpScreen } from './OtpScreen';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const codeSent: RootState = {
  auth: {
    status: 'signedOut',
    session: null,
    phone: '9876543210',
    challenge: 'codeSent',
    error: null,
  },
};

function renderOtp(authApi: AuthApi) {
  const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() }, codeSent);
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SafeAreaProvider initialMetrics={metrics}>
        <Provider store={store}>{children}</Provider>
      </SafeAreaProvider>
    );
  }
  return render(<OtpScreen onChangeNumber={jest.fn()} />, { wrapper: Wrapper });
}

describe('OtpScreen', () => {
  it('verifies a code, resends it after the wait, and goes back to the number', async () => {
    jest.useFakeTimers();
    try {
      let release: (value: Session) => void = () => undefined;
      let releaseSend: (mode: 'otp') => void = () => undefined;
      const onChangeNumber = jest.fn();
      const authApi: AuthApi = {
        refresh: jest.fn(async () => session()),
        verifyOtp: jest.fn(
          () =>
            new Promise((resolve) => {
              release = resolve;
            }),
        ),
        sendOtp: jest.fn(
          () =>
            new Promise<'otp'>((resolve) => {
              releaseSend = resolve;
            }),
        ),
      };
      const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() }, codeSent);
      const view = render(<OtpScreen onChangeNumber={onChangeNumber} />, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <SafeAreaProvider initialMetrics={metrics}>
            <Provider store={store}>{children}</Provider>
          </SafeAreaProvider>
        ),
      });

      expect(view.getByText(otpHeadingLead, { exact: false })).toBeTruthy();
      expect(view.getByText(otpHeadingAccent)).toBeTruthy();
      expect(view.getByText('Sent by SMS to +91 98765 43210')).toBeTruthy();
      expect(view.getByText('10:00')).toBeTruthy();
      expect(view.getByText('Resend in 0:30')).toBeTruthy();
      expect(view.getByText(otpSafety)).toBeTruthy();
      fireEvent.press(view.getByLabelText('Verify and continue'));
      fireEvent.press(view.getByLabelText('Resend code'));
      expect(authApi.verifyOtp).not.toHaveBeenCalled();
      expect(authApi.sendOtp).not.toHaveBeenCalled();

      fireEvent.changeText(view.getByLabelText('Verification code'), '12');
      fireEvent.changeText(view.getByLabelText('Verification code'), '123456');
      fireEvent.press(view.getByLabelText('Verify and continue'));
      fireEvent.press(view.getByLabelText('Verify and continue'));
      expect(authApi.verifyOtp).toHaveBeenCalledTimes(1);

      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_000);
      });
      expect(view.getByText('Resend')).toBeTruthy();
      fireEvent.press(view.getByLabelText('Resend code'));
      expect(authApi.sendOtp).not.toHaveBeenCalled();

      await act(async () => {
        release(session());
      });

      fireEvent.press(view.getByLabelText('Resend code'));
      fireEvent.press(view.getByLabelText('Resend code'));
      expect(authApi.sendOtp).toHaveBeenCalledTimes(1);
      expect(view.getByText('Resend in 0:30')).toBeTruthy();
      await act(async () => {
        releaseSend('otp');
      });

      await act(async () => {
        await jest.advanceTimersByTimeAsync(601_000);
      });
      expect(view.getByText(/Code expired/)).toBeTruthy();
      fireEvent.press(view.getByLabelText('Resend code'));
      expect(authApi.sendOtp).toHaveBeenCalledTimes(2);

      fireEvent.press(view.getByLabelText('Back'));
      fireEvent.press(view.getByLabelText('Wrong number? Change it'));
      expect(onChangeNumber).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('reads the code from a MedMate login SMS', () => {
    const view = renderOtp({
      sendOtp: jest.fn(async () => 'otp' as const),
      verifyOtp: jest.fn(async () => session()),
      refresh: jest.fn(async () => session()),
    });
    const field = view.getByLabelText('Verification code');
    expect(field.props.textContentType).toBe('oneTimeCode');
    expect(field.props.autoComplete).toBe('sms-otp');
    fireEvent.changeText(
      field,
      '200928 is your MedMate login OTP, valid for 10 minutes. Never share this OTP with anyone, including MedMate staff. - MedMate India Technology Pvt Ltd',
    );
    expect(view.getByDisplayValue('200928')).toBeTruthy();
  });

  it('shows a rejected code', async () => {
    const view = renderOtp({
      sendOtp: jest.fn(async () => 'otp' as const),
      verifyOtp: jest.fn(async () => {
        throw new ApiError(401, 'Unauthorized', 'Code was not accepted');
      }),
      refresh: jest.fn(async () => session()),
    });
    fireEvent.changeText(view.getByLabelText('Verification code'), '123456');
    await act(async () => {
      fireEvent.press(view.getByLabelText('Verify and continue'));
      await Promise.resolve();
    });
    expect(view.getByText('Code was not accepted')).toBeTruthy();
  });
});

function session(): Session {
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
