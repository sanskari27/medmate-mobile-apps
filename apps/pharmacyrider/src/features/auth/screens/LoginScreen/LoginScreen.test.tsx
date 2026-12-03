import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createMemorySessionStore } from '../../../../services/storage/session-store';
import { createAppStore } from '../../../../store/store';
import type { AuthApi } from '../../api/auth.api';
import {
  getCodeLabel,
  languageLabel,
  phoneHint,
  phoneLabel,
  riderBenefits,
  riderBody,
  riderEyebrow,
  riderHeadingLead,
  riderHeadingRest,
  signInHeading,
} from '../../utils/copy';
import { formatNational } from '../../utils/phone';
import { LoginScreen } from './LoginScreen';
import type { Session } from '../../types/auth';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderLogin(
  authApi: AuthApi = {
    sendOtp: jest.fn(async () => 'otp' as const),
    verifyOtp: jest.fn(async () => session()),
    refresh: jest.fn(async () => session()),
  },
) {
  const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SafeAreaProvider initialMetrics={metrics}>
        <Provider store={store}>{children}</Provider>
      </SafeAreaProvider>
    );
  }
  return {
    authApi,
    ...render(<LoginScreen />, { wrapper: Wrapper }),
  };
}

describe('LoginScreen', () => {
  it('shows the rider pitch and keeps an incomplete number from requesting a code', () => {
    const view = renderLogin();
    expect(view.getByRole('header')).toBeTruthy();
    expect(view.getByText('Mate')).toBeTruthy();
    expect(view.getByText(riderEyebrow)).toBeTruthy();
    expect(view.getByText(riderHeadingLead)).toBeTruthy();
    expect(view.getByText(riderHeadingRest)).toBeTruthy();
    expect(view.getByText(riderBody)).toBeTruthy();
    for (const benefit of riderBenefits) {
      expect(view.getByText(benefit.title)).toBeTruthy();
      expect(view.getByText(benefit.body)).toBeTruthy();
    }
    expect(view.getByText(signInHeading)).toBeTruthy();
    expect(view.getByText(phoneHint)).toBeTruthy();
    expect(view.queryByText('Enter an Indian mobile number')).toBeNull();

    fireEvent.press(view.getByLabelText(languageLabel));
    expect(view.getByLabelText(languageLabel)).toBeTruthy();

    const input = view.getByLabelText(phoneLabel);
    expect(input.props.value).toBe('');
    fireEvent(input, 'submitEditing');
    expect(view.authApi.sendOtp).not.toHaveBeenCalled();
    expect(view.queryByText(/We'll send a 6-digit code/)).toBeNull();

    fireEvent.changeText(input, '98450');
    expect(view.getByLabelText(phoneLabel).props.value).toBe('98450');
    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(view.authApi.sendOtp).not.toHaveBeenCalled();
    expect(view.queryByText(/We'll send a 6-digit code/)).toBeNull();
  });

  it('rejects a 10-digit number that is not an Indian mobile', () => {
    const view = renderLogin();
    fireEvent.changeText(view.getByLabelText(phoneLabel), '5845012345');
    expect(view.getByText('Enter an Indian mobile number')).toBeTruthy();
    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(view.authApi.sendOtp).not.toHaveBeenCalled();
    expect(view.queryByText(/We'll send a 6-digit code/)).toBeNull();
  });

  it('asks the server for a code', async () => {
    let release: (mode: 'otp') => void = () => undefined;
    const view = renderLogin({
      sendOtp: jest.fn(
        () =>
          new Promise<'otp'>((resolve) => {
            release = resolve;
          }),
      ),
      verifyOtp: jest.fn(async () => session()),
      refresh: jest.fn(async () => session()),
    });
    fireEvent.changeText(view.getByLabelText(phoneLabel), '98 450-12345999');
    const input = view.getByLabelText(phoneLabel);
    expect(input.props.value).toBe(formatNational('9845012345'));

    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(view.getByLabelText(getCodeLabel)).toBeDisabled();
    expect(view.authApi.sendOtp).toHaveBeenCalledWith('+919845012345');

    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(view.authApi.sendOtp).toHaveBeenCalledTimes(1);

    release('otp');
    await act(() => Promise.resolve());
    expect(view.queryByText(/We'll send a 6-digit code/)).toBeNull();
    expect(view.getByLabelText(getCodeLabel)).toBeEnabled();

    fireEvent.changeText(input, '9845012346');
    expect(view.getByLabelText(phoneLabel).props.value).toBe(formatNational('9845012346'));
  });

  it('shows the server error and stays on the number', async () => {
    const view = renderLogin({
      sendOtp: jest.fn(async () => {
        throw new Error('OTP could not be sent');
      }),
      verifyOtp: jest.fn(async () => session()),
      refresh: jest.fn(async () => session()),
    });
    fireEvent.changeText(view.getByLabelText(phoneLabel), '9845012345');
    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(await view.findByText('OTP could not be sent')).toBeTruthy();
    expect(view.queryByText(/We'll send a 6-digit code/)).toBeNull();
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
      phone: '+919845012345',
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
