import type { ReactNode } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { createMemorySessionStore } from '../../../../services/storage/session-store';
import { createAppStore } from '../../../../store/store';
import { ApiError } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { publishProfileReload } from '../../../../services/push/target';
import { initialAuthState } from '../../../auth/store/auth.slice';
import type { Session } from '../../../auth/types/auth';
import { createProfileApi, type ProfileApi } from '../../api/profile.api';
import { createWorkRatesApi, type WorkRatesApi } from '../../api/work-rates.api';
import { emptyWorkRates } from '../../types/work';
import { workRates } from '../../../../../test/work-rates';
import { emptyProfile, type RiderProfile } from '../../types/profile';
import { takeDocument, takeSelfie } from '../../utils/selfie';
import {
  aboutTitle,
  acceptLabel,
  addSelfieLabel,
  agreeLabel,
  bankCardTitle,
  attachDocumentLabel,
  bankKindLabel,
  continueLabel,
  documentAddedLabel,
  emailLabel,
  helpBody,
  helpLabel,
  identityTitle,
  joinTitle,
  loadError,
  loadingLabel,
  ratesFootnote,
  locationDenied,
  partnerTitle,
  payoutFallback,
  photosOnFileLabel,
  rejectedTitle,
  retryLabel,
  setDateLabel,
  submitLabel,
  takePhotoLabel,
  uploadLabel,
  updateDocumentLabel,
  updateLabel,
  upiKindLabel,
} from '../../utils/copy';
import { goOnlineLabel } from '../../../dashboard/utils/copy';
import { verificationTitle } from '../../../verification/utils/copy';
import { OnboardingFlow, OnboardingScreen } from './OnboardingScreen';

jest.mock('../../utils/selfie', () => ({
  takeSelfie: jest.fn(),
  takeDocument: jest.fn(),
}));

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

jest.mock('../../api/work-rates.api', () => {
  const actual = jest.requireActual(
    '../../api/work-rates.api',
  ) as typeof import('../../api/work-rates.api');
  const { workRates: rates } = jest.requireActual(
    '../../../../../test/work-rates',
  ) as typeof import('../../../../../test/work-rates');
  return {
    ...actual,
    createWorkRatesApi: jest.fn(() => ({
      read: jest.fn(async () => rates),
    })),
  };
});

jest.mock('../../api/profile.api', () => {
  const actual = jest.requireActual(
    '../../api/profile.api',
  ) as typeof import('../../api/profile.api');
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

function renderFlow(api: ProfileApi, ratesApi?: WorkRatesApi) {
  return render(
    <OnboardingFlow
      token="token"
      api={api}
      ratesApi={ratesApi ?? { read: async () => workRates }}
      today={today}
    />,
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
      ),
    },
  );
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
  beforeEach(() => {
    jest.mocked(takeSelfie).mockReset();
    jest.mocked(takeDocument).mockReset();
    jest.mocked(readCurrentPin).mockReset();
    jest.mocked(readCurrentPin).mockResolvedValue(null);
  });

  it('saves about you, identity, and bank, then shows the submitted state', async () => {
    const saved = [
      emptyProfile({ partnerType: 'DELIVERY_PARTNER' }),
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
    const view = renderFlow(api);
    expect(view.getByText(loadingLabel)).toBeTruthy();
    expect(await view.findByText(joinTitle)).toBeTruthy();
    expect(view.getByText('Step 1 of 4 · saved as you go')).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpLabel));
    expect(view.getByText(helpBody)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpLabel));
    expect(view.queryByText(helpBody)).toBeNull();
    expect(view.getByText('from ₹25')).toBeTruthy();
    expect(view.getByText('up to ₹300')).toBeTruthy();
    expect(view.getByText('Anytime')).toBeTruthy();
    expect(view.getByText('+ ₹6/km after 2 km, extra pickups, waiting, rain')).toBeTruthy();
    expect(view.getByText(ratesFootnote)).toBeTruthy();
    expect(view.getByText('MOST RIDERS')).toBeTruthy();
    fireEvent.press(view.getByLabelText('MedMate employee'));
    expect(view.getByLabelText('MedMate employee').props.accessibilityState.selected).toBe(true);
    fireEvent.press(view.getByLabelText('Delivery partner'));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(aboutTitle)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Full name (as on Aadhaar)'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText(emailLabel), 'not-an-email');
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(view.getByText('Email is not valid')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(emailLabel), 'imran@medmate.in');
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('Year 2010'));
    fireEvent.press(view.getByLabelText('January'));
    fireEvent.press(view.getByLabelText('Day 1'));
    fireEvent.press(view.getByLabelText(setDateLabel));
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(view.getByText('You must be 18 or older')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('Year 1990'));
    fireEvent.press(view.getByLabelText('January'));
    fireEvent.press(view.getByLabelText('Day 15'));
    fireEvent.press(view.getByLabelText(setDateLabel));
    fireEvent.changeText(view.getByLabelText('Emergency contact'), '9845012345');
    fireEvent.changeText(view.getByLabelText('Referral code (optional)'), 'no');
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(view.getByText('Referral code is not valid')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Referral code (optional)'), 'MMIP421');
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(identityTitle)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Aadhaar number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('PAN'), 'abcde1234f');
    jest.mocked(takeDocument).mockResolvedValue({
      kind: 'photo',
      file: { uri: 'file://card.jpg', name: 'card.jpg', type: 'image/jpeg' },
    });
    jest.mocked(readCurrentPin).mockResolvedValue({ latitude: 12.9, longitude: 77.6 });
    jest
      .mocked(takeSelfie)
      .mockResolvedValueOnce({
        kind: 'photo',
        file: { uri: 'file://one.jpg', name: 'one.jpg', type: 'image/jpeg' },
      })
      .mockResolvedValueOnce({
        kind: 'photo',
        file: { uri: 'file://two.jpg', name: 'two.jpg', type: 'image/jpeg' },
      })
      .mockResolvedValueOnce({
        kind: 'photo',
        file: { uri: 'file://three.jpg', name: 'three.jpg', type: 'image/jpeg' },
      });
    fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[0]);
    fireEvent.press(view.getByLabelText('Close dialog'));
    expect(view.queryByLabelText(uploadLabel)).toBeNull();
    await act(async () => {
      fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[0]);
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(uploadLabel));
    });
    expect(view.getByText(documentAddedLabel)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(updateDocumentLabel));
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(takePhotoLabel));
    });
    for (let index = 0; index < 4; index += 1) {
      await act(async () => {
        fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[0]);
      });
      await act(async () => {
        fireEvent.press(view.getByLabelText(takePhotoLabel));
      });
    }
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.press(view.getByLabelText('Remove photo 1'));
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    fireEvent.press(view.getByLabelText(agreeLabel));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(bankCardTitle)).toBeTruthy();
    expect(view.getByText('Anytime')).toBeTruthy();
    expect(view.getByText('Cash out whenever you want')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText(identityTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(bankCardTitle)).toBeTruthy();

    fireEvent.press(view.getByLabelText(upiKindLabel));
    fireEvent.changeText(view.getByLabelText('UPI ID'), 'nope');
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(view.getByText('UPI ID is not valid')).toBeTruthy();
    expect(view.getByText('Payout confirmation is required')).toBeTruthy();
    fireEvent.press(view.getByLabelText(bankKindLabel));
    fireEvent.changeText(view.getByLabelText('Account holder'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText('Account number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('IFSC'), 'hdfc0001234');
    expect(view.getByRole('checkbox', { name: acceptLabel }).props.accessibilityState.checked).toBe(
      false,
    );
    fireEvent.press(view.getByLabelText(acceptLabel));
    expect(view.getByRole('checkbox', { name: acceptLabel }).props.accessibilityState.checked).toBe(
      true,
    );
    await act(async () => {
      fireEvent.press(view.getByLabelText(submitLabel));
    });
    expect(await view.findByText(verificationTitle)).toBeTruthy();
    expect(view.queryByLabelText(updateLabel)).toBeNull();
    expect(api.save).toHaveBeenCalledTimes(5);
  });

  it('shows a camera denial, a save failure, and a profile that is already approved', async () => {
    jest.mocked(takeSelfie).mockResolvedValueOnce({ kind: 'denied' });
    jest.mocked(takeSelfie).mockResolvedValueOnce({ kind: 'cancelled' });
    const api: ProfileApi = {
      read: jest.fn(async () =>
        emptyProfile({
          partnerType: 'DELIVERY_PARTNER',
          name: 'Imran Pasha',
          email: 'imran@medmate.in',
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
    expect(view.getByText('Allow the camera or photo library to add this image.')).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    fireEvent.changeText(view.getByLabelText('Aadhaar number'), '123456789012');
    fireEvent.changeText(view.getByLabelText('PAN'), 'ABCDE1234F');
    jest.mocked(takeDocument).mockResolvedValueOnce({ kind: 'denied' });
    await act(async () => {
      fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[0]);
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(takePhotoLabel));
    });
    jest.mocked(takeDocument).mockResolvedValueOnce({ kind: 'cancelled' });
    await act(async () => {
      fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[1]);
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(uploadLabel));
    });
    jest.mocked(takeDocument).mockResolvedValue({
      kind: 'photo',
      file: { uri: 'file://card.jpg', name: 'card.jpg', type: 'image/jpeg' },
    });
    for (let index = 0; index < 5; index += 1) {
      await act(async () => {
        fireEvent.press(view.getAllByLabelText(attachDocumentLabel)[0]);
      });
      await act(async () => {
        fireEvent.press(view.getByLabelText(index === 1 ? uploadLabel : takePhotoLabel));
      });
    }
    fireEvent.press(view.getByLabelText(agreeLabel));
    jest.mocked(readCurrentPin).mockResolvedValueOnce(null);
    jest.mocked(takeSelfie).mockResolvedValue({
      kind: 'photo',
      file: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
    expect(view.getByText(locationDenied)).toBeTruthy();
    jest.mocked(readCurrentPin).mockResolvedValue({ latitude: 12.9, longitude: 77.6 });
    await act(async () => {
      fireEvent.press(view.getByLabelText(addSelfieLabel));
    });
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
    expect(await done.findByText(goOnlineLabel)).toBeTruthy();
    expect(done.queryByLabelText(updateLabel)).toBeNull();
  });

  it('keeps saved documents and numbers editable until the photo limit', async () => {
    const view = renderFlow({
      read: jest.fn(async () =>
        emptyProfile({
          partnerType: 'DELIVERY_PARTNER',
          name: 'Imran Pasha',
          email: 'imran@medmate.in',
          dateOfBirth: '1990-01-15',
          emergencyPhone: '+919845012345',
          aadhaarNumber: '123456789012',
          panNumber: 'ABCDE1234F',
          aadhaarDocument: true,
          panDocument: true,
          photoCount: 5,
        }),
      ),
      save: jest.fn(),
    });
    expect(await view.findByText(identityTitle)).toBeTruthy();
    expect(view.getByDisplayValue('123456789012')).toBeTruthy();
    expect(view.getAllByLabelText(updateDocumentLabel)).toHaveLength(2);
    expect(view.getByText(photosOnFileLabel)).toBeTruthy();
    expect(view.getByLabelText(addSelfieLabel).props.accessibilityState.disabled).toBe(true);
    fireEvent.changeText(view.getByLabelText('PAN'), 'ABCDE1234G');
    expect(view.getByDisplayValue('ABCDE1234G')).toBeTruthy();
  });

  it('lets a rejected rider edit again and retries a failed load', async () => {
    const rejected: ProfileApi = {
      read: jest.fn(async () =>
        emptyProfile({ verificationStatus: 'rejected', reviewComment: null }),
      ),
      save: jest.fn(async () => emptyProfile({ verificationStatus: 'approved' })),
    };
    const view = renderFlow(rejected);
    expect(await view.findByText(rejectedTitle)).toBeTruthy();
    expect(view.getByText('Update the details and submit again.')).toBeTruthy();
    fireEvent.press(view.getByLabelText(updateLabel));
    expect(view.getByText(joinTitle)).toBeTruthy();

    const commented: ProfileApi = {
      read: jest.fn(async () =>
        emptyProfile({ verificationStatus: 'rejected', reviewComment: 'PAN is unclear' }),
      ),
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
    expect(await retry.findByText(joinTitle)).toBeTruthy();
    expect(retry.getByText('Delivery partner')).toBeTruthy();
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

  it('stays on the unfinished step when payout or the saved profile is still incomplete', async () => {
    const incompleteBank = emptyProfile({
      partnerType: 'MEDMATE_EMPLOYEE',
      name: 'Imran Pasha',
      email: 'imran@medmate.in',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      aadhaarNumber: '123456789012',
      panNumber: 'ABCDE1234F',
      policeConsent: true,
      aadhaarDocument: true,
      panDocument: true,
      drivingLicenceDocument: true,
      rcDocument: true,
      insuranceDocument: true,
      photoCount: 2,
    });
    const blocked = jest.fn();
    const bankView = renderFlow({
      read: jest.fn(async () => incompleteBank),
      save: blocked,
    });
    expect(await bankView.findByText(bankCardTitle)).toBeTruthy();
    expect(bankView.getByText(payoutFallback)).toBeTruthy();
    expect(bankView.queryByLabelText(submitLabel)).toBeNull();
    fireEvent.press(bankView.getByLabelText(continueLabel));
    expect(blocked).not.toHaveBeenCalled();
    expect(bankView.getByText('Account holder is required')).toBeTruthy();
    expect(bankView.getByText('Account number is required')).toBeTruthy();
    expect(bankView.getByText('IFSC is required')).toBeTruthy();
    expect(bankView.getByText('Payout confirmation is required')).toBeTruthy();

    const ready = emptyProfile({
      ...incompleteBank,
      payoutKind: 'bank',
      accountHolder: 'Imran Pasha',
      accountNumber: '123456789012',
      ifsc: 'HDFC0001234',
      payoutAccepted: true,
    });
    const corrected = renderFlow({
      read: jest.fn(async () => ready),
      save: jest.fn(async () =>
        emptyProfile({ verificationStatus: 'pending', email: 'not-an-email' }),
      ),
    });
    expect(await corrected.findByText(bankCardTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(corrected.getByLabelText(submitLabel));
    });
    expect(await corrected.findByText(aboutTitle)).toBeTruthy();
    expect(corrected.getByText('Email is not valid')).toBeTruthy();
    expect(corrected.queryByText(verificationTitle)).toBeNull();
  });

  it('stays on bank when the save is still incomplete, and shows approval when staff already accepted it', async () => {
    const ready = emptyProfile({
      partnerType: 'DELIVERY_PARTNER',
      name: 'Imran Pasha',
      email: 'imran@medmate.in',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      aadhaarNumber: '123456789012',
      panNumber: 'ABCDE1234F',
      policeConsent: true,
      aadhaarDocument: true,
      panDocument: true,
      drivingLicenceDocument: true,
      rcDocument: true,
      insuranceDocument: true,
      photoCount: 2,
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
    expect(await view.findByText(bankCardTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(submitLabel));
    });
    expect(view.getByText(bankCardTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(submitLabel));
    });
    expect(await view.findByText(goOnlineLabel)).toBeTruthy();
  });

  it('does not save or finish while required details are missing', async () => {
    const early = jest.fn(async () => emptyProfile({ verificationStatus: 'pending' }));
    const view = renderFlow({
      read: jest.fn(async () => emptyProfile()),
      save: early,
    });
    expect(await view.findByText(joinTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(aboutTitle)).toBeTruthy();
    expect(early).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(await view.findByText('Full name is required')).toBeTruthy();
    expect(view.getByText('Email is required')).toBeTruthy();
    expect(view.getByText('Date of birth is required')).toBeTruthy();
    expect(view.getByText('Emergency contact is required')).toBeTruthy();
    expect(early).toHaveBeenCalledTimes(1);

    fireEvent.changeText(view.getByLabelText('Full name (as on Aadhaar)'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText(emailLabel), 'imran@medmate.in');
    fireEvent.changeText(view.getByLabelText('Emergency contact'), '9845012345');
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('Year 1990'));
    fireEvent.press(view.getByLabelText('January'));
    fireEvent.press(view.getByLabelText('Day 15'));
    fireEvent.press(view.getByLabelText(setDateLabel));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(identityTitle)).toBeTruthy();
    expect(view.queryByText(verificationTitle)).toBeNull();
    expect(view.queryByText(goOnlineLabel)).toBeNull();
    fireEvent.press(view.getByLabelText(continueLabel));
    expect(early).toHaveBeenCalledTimes(2);
    expect(view.getByText('Aadhaar number is required')).toBeTruthy();
    expect(view.getByText('Aadhaar document is required')).toBeTruthy();
    expect(view.getByText('PAN is required')).toBeTruthy();
    expect(view.getByText('Driving licence is required')).toBeTruthy();
    expect(view.getByText('RC is required')).toBeTruthy();
    expect(view.getByText('Police consent is required')).toBeTruthy();
    expect(view.getByText('Photos are required')).toBeTruthy();
  });

  it('keeps what you typed when you go back', async () => {
    const api: ProfileApi = {
      read: jest.fn(async () => emptyProfile()),
      save: jest.fn(async () => emptyProfile()),
    };
    const view = renderFlow(api);
    expect(await view.findByText(joinTitle)).toBeTruthy();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(aboutTitle)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText('Full name (as on Aadhaar)'), 'Imran Pasha');
    fireEvent.changeText(view.getByLabelText(emailLabel), 'imran@medmate.in');
    fireEvent.changeText(view.getByLabelText('Emergency contact'), '9845012345');
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('Year 1990'));
    fireEvent.press(view.getByLabelText('January'));
    fireEvent.press(view.getByLabelText('Day 15'));
    fireEvent.press(view.getByLabelText(setDateLabel));
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(await view.findByText(identityTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByDisplayValue('Imran Pasha')).toBeTruthy();
    expect(view.getByDisplayValue('9845012345')).toBeTruthy();
    expect(view.getByText('15/01/1990')).toBeTruthy();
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
    expect(await view.findByText(joinTitle)).toBeTruthy();
    expect(createProfileApi).toHaveBeenCalledWith(configuredApiBaseUrl());
    expect(createWorkRatesApi).toHaveBeenCalledWith(configuredApiBaseUrl());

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
    expect(await empty.findByText(joinTitle)).toBeTruthy();
  });

  it('shows dashes and still saves when the rate amounts are unavailable', async () => {
    const save = jest.fn(async () => emptyProfile({ partnerType: 'DELIVERY_PARTNER' }));
    const view = renderFlow(
      { read: jest.fn(async () => emptyProfile()), save },
      { read: async () => Promise.reject(new Error('offline')) },
    );
    expect(await view.findByText(joinTitle)).toBeTruthy();
    expect(view.getAllByText('-')).toHaveLength(2);
    expect(view.getByText('+ -/km after 2 km, extra pickups, waiting, rain')).toBeTruthy();
    expect(view.getByText('Anytime')).toBeTruthy();
    expect(view.queryByText(loadError)).toBeNull();
    await act(async () => {
      fireEvent.press(view.getByLabelText(continueLabel));
    });
    expect(save).toHaveBeenCalledWith('token', { partnerType: 'DELIVERY_PARTNER' });
    expect(await view.findByText(aboutTitle)).toBeTruthy();
  });

  it('shows dashes when every amount is unset', async () => {
    const view = renderFlow(
      { read: jest.fn(async () => emptyProfile()), save: jest.fn() },
      { read: async () => emptyWorkRates },
    );
    expect(await view.findByText(partnerTitle)).toBeTruthy();
    expect(view.getAllByText('-')).toHaveLength(2);
  });

  it('reloads the profile when a verification push arrives', async () => {
    const read = jest.fn(async () => emptyProfile());
    const view = renderFlow({ read, save: jest.fn() });
    expect(await view.findByText(partnerTitle)).toBeTruthy();
    expect(read).toHaveBeenCalledTimes(1);
    await act(async () => {
      publishProfileReload();
    });
    expect(read.mock.calls.length).toBeGreaterThan(1);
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
