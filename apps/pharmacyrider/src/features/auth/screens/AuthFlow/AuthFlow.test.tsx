import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createMemorySessionStore } from '../../../../services/storage/session-store';
import { createAppStore } from '../../../../store/store';
import type { AuthApi } from '../../api/auth.api';
import type { Session } from '../../types/auth';
import { getCodeLabel, otpHeadingAccent, phoneLabel, signInHeading } from '../../utils/copy';
import { AuthFlow } from './AuthFlow';

jest.mock('../../../onboarding/screens/OnboardingScreen/OnboardingScreen', () => {
  const { Text } = jest.requireActual('react-native') as typeof import('react-native');
  return { OnboardingScreen: () => <Text>About you</Text> };
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('AuthFlow', () => {
  it('opens the code screen after a code is sent and signs in when it is accepted', async () => {
    let releaseSend: (mode: 'otp') => void = () => undefined;
    const authApi: AuthApi = {
      refresh: jest.fn(async () => session()),
      sendOtp: jest.fn(
        () =>
          new Promise<'otp'>((resolve) => {
            releaseSend = resolve;
          }),
      ),
      verifyOtp: jest.fn(async () => session()),
    };
    const store = createAppStore({ authApi, sessionStore: createMemorySessionStore() });
    const view = render(<AuthFlow />, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SafeAreaProvider initialMetrics={metrics}>
          <Provider store={store}>{children}</Provider>
        </SafeAreaProvider>
      ),
    });

    expect(view.getByText(signInHeading)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(phoneLabel), '9845012345');
    fireEvent.press(view.getByLabelText(getCodeLabel));
    expect(view.getByText(signInHeading)).toBeTruthy();
    await act(async () => {
      releaseSend('otp');
    });
    expect(view.getByText(otpHeadingAccent)).toBeTruthy();

    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText(signInHeading)).toBeTruthy();

    fireEvent.press(view.getByLabelText(getCodeLabel));
    await act(async () => {
      releaseSend('otp');
    });
    fireEvent.changeText(view.getByLabelText('Verification code'), '123456');
    await act(async () => {
      fireEvent.press(view.getByLabelText('Verify and continue'));
      await Promise.resolve();
    });
    expect(view.getByText('About you')).toBeTruthy();
    expect(authApi.verifyOtp).toHaveBeenCalledWith('+919845012345', '123456');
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
