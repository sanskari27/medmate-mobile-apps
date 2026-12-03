import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { createMemorySessionStore } from '../../../../services/storage/session-store';
import { createAppStore } from '../../../../store/store';
import { ApiError } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { initialAuthState } from '../../../auth/store/auth.slice';
import type { Session } from '../../../auth/types/auth';
import { createProfileApi, type ProfileApi } from '../../api/profile.api';
import { emptyProfile, type RiderProfile } from '../../types/profile';
import { takeSelfie } from '../../utils/selfie';
import {
  aboutTitle,
  addSelfieLabel,
  agreeLabel,
  approvedTitle,
  bankKindLabel,
  continueLabel,
  helpBody,
  helpLabel,
  identityTitle,
  loadError,
  loadingLabel,
  rejectedTitle,
  retryLabel,
  submittedTitle,
  updateLabel,
  upiKindLabel,
} from '../../utils/copy';
import { OnboardingFlow, OnboardingScreen } from './OnboardingScreen';

jest.mock('../../utils/selfie', () => ({
  takeSelfie: jest.fn(),
}));

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

jest.mock('../../api/profile.api', () => {
  const actual = jest.requireActual('../../api/profile.api') as typeof import('../../api/profile.api');
  return {
    ...actual,
    createProfileApi: jest.fn(() => ({
      read: jest.fn(async () => ({
        verificationStatus: 'incomplete',
        name: null,
        dateOfBirth: null,
        emergencyPhone: null,
        referralCode: null,
        aadhaarNumber: null,
        panNumber: null,
        policeConsent: false,
        payoutKind: null,
        accountHolder: null,
        accountNumber: null,
        ifsc: null,
        upiId: null,
        payoutAccepted: false,
        photoCount: 0,
        reviewComment: null,
      })),
      save: jest.fn(),
    })),
  };
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const today = new Date(2026, 11, 4);

function renderFlow(api: ProfileApi) {
  return render(<OnboardingFlow token="token" api={api} today={today} />, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
    ),
  });
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('OnboardingFlow', () => {
  it('saves about you, identity, and bank, then shows the submitted state', async () => {
    const saved = [
      emptyProfile({
        name: 'Imran Pasha',
        dateOfBirth: '1990-01-15',
        emergencyPhone: '+919845012345',
        referralCode: 'MMIP421',
      }),
      emptyProfile({
        name: 'Imran Pasha',
        dateOfBirth: '1990-01-15',
        emergencyPhone: '+919845012345',
        aadhaarNumber: '123456789012',
        panNumber: 'ABCDE1234F',
        policeConsent: true,
        photoCount: 1,
      }),
      emptyProfile({
        name: 'Imran Pasha',
        dateOfBirth: '1990-01-15',
        emergencyPhone: '+919845012345',
        aadhaarNumber: '123456789012',
        panNumber: 'ABCDE1234F',
        policeConsent: true,
        photoCount: 1,
      }),
      emptyProfile({ verificationStatus: 'pending', photoCount: 1 }),
    ];
    const api: ProfileApi = {
      read: jest.fn(async () => emptyProfile()),
      save: jest.fn(async () => saved.shift() ?? emptyProfile()),
    };
    jest.mocked(takeSelfie).mockResolvedValue({
      kind: 'photo',
      file: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    jest.mocked(readCurrentPin).mockResolvedValueOnce(null);
    const view = renderFlow(api);
    expect(view.getByText(loadingLabel)).toBeTruthy();
    expect(await view.findByText(aboutTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpLabel));
    expect(view.getByText(helpBody)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpLabel));
    expect(view.queryByText(helpBody)).toBeNull();

    fireEvent.changeText(view.getByLabelText('Full name (as on Aadhaar)'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText('Date of birth'), '01012010');
    expect(view.getByText('You must be 18 or older')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Date of birth'), '15011990');
    fireEvent.changeText(view.getByLabelText('Emergency contact'), '9845012345');
    fireEvent.changeText(view.getByLabelText('Referral code (optional)'), 'no');
    expect(view.getByText('Referral code is not valid')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Referral code (optional)'), 'MMIP421');
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(identityTitle)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Aadhaar number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('PAN'), 'abcde1234f');
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    fireEvent.press(view.getByLabelText(agreeLabel));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText('Bank account or UPI')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText(identityTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText('Bank account or UPI')).toBeTruthy();

    fireEvent.press(view.getByLabelText(upiKindLabel));
    fireEvent.changeText(view.getByLabelText('UPI ID'), 'nope');
    expect(view.getByText('UPI ID is not valid')).toBeTruthy();
    fireEvent.press(view.getByLabelText(bankKindLabel));
    fireEvent.changeText(view.getByLabelText('Account holder'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText('Account number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('IFSC'), 'hdfc0001234');
    fireEvent.press(view.getByLabelText('I accept the info is correct'));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(submittedTitle)).toBeTruthy();
    expect(api.save).toHaveBeenCalledTimes(4);
  });

  it('shows a camera denial, a save failure, and a profile that is already approved', async () => {
    jest.mocked(takeSelfie).mockResolvedValueOnce({ kind: 'denied' });
    jest.mocked(takeSelfie).mockResolvedValueOnce({ kind: 'cancelled' });
    const api: ProfileApi = {
      read: jest.fn(async () =>
        emptyProfile({
          name: 'Imran Pasha',
          dateOfBirth: '1990-01-15',
          emergencyPhone: '+919845012345',
        }),
      ),
      save: jest.fn(async () => {
        throw new ApiError(400, 'Bad request', 'PAN is not valid');
      }),
    };
    const view = renderFlow(api);
    expect(await view.findByText(identityTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    expect(view.getByText('Allow the camera to add a selfie.')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    fireEvent.changeText(view.getByLabelText('Aadhaar number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('PAN'), 'ABCDE1234F');
    fireEvent.press(view.getByLabelText(agreeLabel));
    jest.mocked(takeSelfie).mockResolvedValueOnce({
      kind: 'photo',
      file: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    jest.mocked(readCurrentPin).mockResolvedValueOnce({ latitude: 12.9, longitude: 77.6 });
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(view.getByText('PAN is not valid')).toBeTruthy();

    const approved: ProfileApi = {
      read: jest.fn(async () => emptyProfile({ verificationStatus: 'approved' })),
      save: jest.fn(),
    };
    const done = renderFlow(approved);
    expect(await done.findByText(approvedTitle)).toBeTruthy();
  });

  it('lets a rejected rider edit again and retries a failed load', async () => {
    const rejected: ProfileApi = {
      read: jest.fn(async () => emptyProfile({ verificationStatus: 'rejected', reviewComment: null })),
      save: jest.fn(async () => emptyProfile({ verificationStatus: 'approved' })),
    };
    const view = renderFlow(rejected);
    expect(await view.findByText(rejectedTitle)).toBeTruthy();
    expect(view.getByText('Update the details and submit again.')).toBeTruthy();
    fireEvent.press(view.getByLabelText(updateLabel));
    expect(view.getByText(aboutTitle)).toBeTruthy();

    const commented: ProfileApi = {
      read: jest.fn(async () => emptyProfile({ verificationStatus: 'rejected', reviewComment: 'PAN is unclear' })),
      save: jest.fn(),
    };
    const withComment = renderFlow(commented);
    expect(await withComment.findByText('PAN is unclear')).toBeTruthy();

    const gate = deferred<RiderProfile>();
    let reads = 0;
    const flaky: ProfileApi = {
      read: jest.fn(() => {
        reads += 1;
        if (reads === 1) return Promise.reject(new Error('offline'));
        return gate.promise;
      }),
      save: jest.fn(),
    };
    const retry = renderFlow(flaky);
    expect(await retry.findByText(loadError)).toBeTruthy();
    fireEvent.press(retry.getByLabelText(retryLabel));
    expect(retry.getByText(loadingLabel)).toBeTruthy();
    await act(async () => {
      gate.resolve(emptyProfile({ verificationStatus: 'pending' }));
    });
    expect(await retry.findByText(submittedTitle)).toBeTruthy();
  });

  it('ignores a profile response after the screen is gone', async () => {
    const success = deferred<RiderProfile>();
    const failure = deferred<RiderProfile>();
    const first = renderFlow({ read: () => success.promise, save: jest.fn() });
    first.unmount();
    const second = renderFlow({ read: () => failure.promise, save: jest.fn() });
    second.unmount();
    await act(async () => {
      success.resolve(emptyProfile());
      failure.reject(new Error('offline'));
    });
  });

  it('stays on bank when the save is still incomplete, and shows approval when staff already accepted it', async () => {
    const ready = emptyProfile({
      name: 'Imran Pasha',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      aadhaarNumber: '123456789012',
      panNumber: 'ABCDE1234F',
      policeConsent: true,
      photoCount: 1,
      payoutKind: 'bank',
      accountHolder: 'Imran Pasha',
      accountNumber: '123456789012',
      ifsc: 'HDFC0001234',
      payoutAccepted: true,
    });
    const responses = [ready, emptyProfile({ verificationStatus: 'approved' })];
    const api: ProfileApi = {
      read: jest.fn(async () => ready),
      save: jest.fn(async () => responses.shift() ?? ready),
    };
    const view = renderFlow(api);
    expect(await view.findByText('Bank account or UPI')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(view.getByText('Bank account or UPI')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(approvedTitle)).toBeTruthy();
  });

  it('opens the stepper from the signed-in session', async () => {
    const store = createAppStore(
      {
        authApi: { sendOtp: jest.fn(), verifyOtp: jest.fn(), refresh: jest.fn() },
        sessionStore: createMemorySessionStore(),
      },
      {
        auth: {
          ...initialAuthState,
          status: 'signedIn',
          session: session(),
        },
      },
    );
    const view = render(<OnboardingScreen />, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SafeAreaProvider initialMetrics={metrics}>
          <Provider store={store}>{children}</Provider>
        </SafeAreaProvider>
      ),
    });
    expect(await view.findByText(aboutTitle)).toBeTruthy();
    expect(createProfileApi).toHaveBeenCalledWith(configuredApiBaseUrl());

    const signedOut = createAppStore({
      authApi: { sendOtp: jest.fn(), verifyOtp: jest.fn(), refresh: jest.fn() },
      sessionStore: createMemorySessionStore(),
    });
    const empty = render(<OnboardingScreen />, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SafeAreaProvider initialMetrics={metrics}>
          <Provider store={signedOut}>{children}</Provider>
        </SafeAreaProvider>
      ),
    });
    expect(await empty.findByText(aboutTitle)).toBeTruthy();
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
