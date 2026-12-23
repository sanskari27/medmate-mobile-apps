import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { Appearance, AppState } from 'react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import {
  idleHomeApi,
  idleProfileApi,
  orderListPayload,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import { savedThemeChoice } from '../../../../services/storage/theme-choice';
import { sessionFixture } from '../../../../../test/session-fixture';
import { initialAddressState } from '../../../address/store/address.slice';
import type { AddressLabel } from '../../../address/types/address';
import { initialHomeState } from '../../../home/store/home.slice';
import { rupee } from '../../../home/utils/copy';
import type { CustomerOrder } from '../../../home/types/order-detail';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import { initialProfileState } from '../../store/profile.slice';
import type { CustomerProfile } from '../../types/profile';
import { AccountFrame } from '../../components/AccountFrame';
import { AccountRow } from '../../components/AccountRow';
import {
  accountBack,
  accountTitle,
  allowedLabel,
  askMeLabel,
  consultation,
  deleteAccount,
  deliveredStat,
  dosageReminder,
  editProfile,
  familyMembers,
  helpRow,
  keepAccount,
  logOut,
  myMedicineRequests,
  myOrders,
  myOrdersDetail,
  myPrescriptions,
  notificationsRow,
  offersAndCoupons,
  ordersStat,
  partnerRow,
  paymentsAndRefunds,
  prescriptionsStat,
  privacyPolicy,
  privacyRow,
  profileComplete,
  referAndEarn,
  savedAddresses,
  staySignedIn,
  termsAndConditions,
  themeLabels,
  useAtCheckout,
} from '../../utils/copy';
import { AccountScreen, type AccountAction } from './AccountScreen';

jest.mock('../../../prescriptions/api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

const sampleOrder: CustomerOrder = {
  id: 'ord-1',
  status: 'CONFIRMATION_PENDING',
  statusNote: null,
  paymentMethod: 'COD',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: null,
  lines: [],
  pharmacies: [],
  address: null,
  deliveryInstructions: null,
  eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
  reward: { earned: 0, walletBalance: 0 },
  currency: 'INR',
  merchandise: '0.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '0.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '0.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: null,
};

beforeEach(() => {
  jest.mocked(createPrescriptionApi).mockReturnValue({
    list: jest.fn(async () => [{ id: 'rx-1' }]),
  } as never);
});

const actions: AccountAction[] = [
  'edit',
  'checkout',
  'orders',
  'offers',
  'refer',
  'prescriptions',
  'requests',
  'dosage',
  'family',
  'consultation',
  'addresses',
  'notifications',
  'privacy',
  'help',
  'terms',
  'policy',
  'payments',
  'partner',
];

describe('AccountScreen', () => {
  it('opens every row and signs out', async () => {
    const onOpen = jest.fn();
    const onBack = jest.fn();
    const ordersLine = myOrdersDetail(1, 1);
    const readyProfile: CustomerProfile = {
      displayName: 'Asha Rao',
      email: 'asha@medmate.in',
      birthday: '1992-04-02',
      gender: 'female',
      bloodGroup: null,
      allergies: [],
      allergyNote: null,
      emergencyName: null,
      emergencyPhone: null,
    };
    const view = renderWithStore(<AccountScreen onBack={onBack} onOpen={onOpen} />, {
      homeApi: idleHomeApi({
        listOrders: jest.fn(async () => orderListPayload([sampleOrder])),
      }),
      profileApi: idleProfileApi({ read: jest.fn(async () => readyProfile) }),
      preloadedState: {
        ...signedInState(),
        address: {
          ...initialAddressState,
          status: 'ready',
          items: [addressFixture({ selected: true, label: 'home' })],
        },
        home: { ...initialHomeState, balance: 15 },
        profile: {
          ...initialProfileState,
          status: 'ready',
          profile: readyProfile,
        },
      },
    });
    expect(view.getByText(accountTitle)).toBeTruthy();
    expect(view.getByText('Asha Rao')).toBeTruthy();
    expect(view.getByText(rupee(15))).toBeTruthy();
    expect(view.getByText('Delivering to Home · 1 saved')).toBeTruthy();
    expect(await view.findByText(ordersStat)).toBeTruthy();
    expect(view.getByText(deliveredStat)).toBeTruthy();
    expect(view.getByText(prescriptionsStat)).toBeTruthy();
    expect(await view.findByLabelText(`1 ${ordersStat}`)).toBeTruthy();
    expect(await view.findByLabelText(`0 ${deliveredStat}`)).toBeTruthy();
    expect(await view.findByLabelText(`1 ${prescriptionsStat}`)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(notificationsRow));
    fireEvent.press(view.getByLabelText(`1 ${ordersStat}`));
    fireEvent.press(view.getByLabelText(`1 ${prescriptionsStat}`));
    fireEvent.press(view.getByLabelText(profileComplete(67)));
    fireEvent.press(view.getByLabelText(editProfile));
    fireEvent.press(view.getByLabelText(useAtCheckout));
    fireEvent.press(await view.findByLabelText(`${myOrders}. ${ordersLine}`));
    fireEvent.press(view.getByLabelText(`${offersAndCoupons}. Coupons you can use today`));
    fireEvent.press(view.getByLabelText(`${referAndEarn}. You both get ₹100 off`));
    fireEvent.press(view.getByLabelText(`${myPrescriptions}. Prescriptions saved on your account`));
    fireEvent.press(
      view.getByLabelText(`${myMedicineRequests}. Can’t find a medicine nearby? Ask us to get it`),
    );
    fireEvent.press(view.getByLabelText(`${dosageReminder}. Reminders and refills for the family`));
    fireEvent.press(view.getByLabelText(`${familyMembers}. Add parents, spouse or children`));
    fireEvent.press(view.getByLabelText(`${consultation}. Talk to a registered doctor`));
    fireEvent.press(view.getByLabelText(`${savedAddresses}. Delivering to Home · 1 saved`));
    fireEvent.press(view.getByLabelText(`${notificationsRow}. ${askMeLabel}`));
    fireEvent.press(
      view.getByLabelText(`${privacyRow}. Permissions, consents, and deleting your data`),
    );
    fireEvent.press(view.getByLabelText(`${helpRow}. FAQs and order help`));
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(termsAndConditions));
    fireEvent.press(view.getByLabelText(paymentsAndRefunds));
    fireEvent.press(view.getByLabelText(`${partnerRow}. List your pharmacy on MedMate`));
    expect(actions.every((action) => onOpen.mock.calls.some((call) => call[0] === action))).toBe(
      true,
    );
    fireEvent.press(view.getByLabelText(`${logOut}. On this device`));
    fireEvent.press(view.getByLabelText(staySignedIn));
    fireEvent.press(view.getByLabelText(`${logOut}. On this device`));
    fireEvent.press(view.getByLabelText(logOut));
    await waitFor(() => expect(view.store.getState().auth.status).toBe('signedOut'));
    expect(onBack).toHaveBeenCalled();
  });

  it('treats a failed orders load as an empty list', async () => {
    const view = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      homeApi: idleHomeApi({
        listOrders: jest.fn(async () => {
          throw new Error('orders down');
        }),
      }),
      preloadedState: signedInState(),
    });
    expect(await view.findByLabelText(`0 ${ordersStat}`)).toBeTruthy();
    expect(view.getAllByText('+91 98765 43210')).toHaveLength(1);
  });

  it('shows empty order stats when there is no session token', async () => {
    const signedIn = signedInState();
    const view = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      preloadedState: {
        ...signedIn,
        auth: { ...signedIn.auth, session: null },
      },
    });
    expect(await view.findByLabelText(`0 ${ordersStat}`)).toBeTruthy();
  });

  it('shows a phone, an empty address label, a failure, and deletes the account', async () => {
    const profileApi = idleProfileApi({
      read: jest.fn(async () => {
        throw new Error('down');
      }),
    });
    const view = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      profileApi,
      preloadedState: {
        ...signedInState(),
        auth: {
          ...signedInState().auth,
          session: {
            ...sessionFixture(),
            account: { ...sessionFixture().account, displayName: null, phone: '' },
          },
        },
        address: {
          ...initialAddressState,
          status: 'ready',
          items: [addressFixture({ selected: true, label: '' as AddressLabel })],
        },
      },
    });
    expect(await view.findByText('down')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Try again'));
    expect(profileApi.read).toHaveBeenCalled();
    fireEvent.press(view.getByLabelText(`${deleteAccount}. Erase your account and personal data`));
    fireEvent.press(view.getByLabelText(keepAccount));
    fireEvent.press(view.getByLabelText(`${deleteAccount}. Erase your account and personal data`));
    fireEvent.press(view.getByLabelText(deleteAccount));
    await waitFor(() => expect(profileApi.remove).toHaveBeenCalled());
    renderWithStore(<AccountFrame title="Plain">{null}</AccountFrame>);
    renderWithStore(<AccountRow title="Plain" icon="info" />);
    const loading = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      profileApi: idleProfileApi({ read: jest.fn(() => new Promise(() => undefined)) }),
      preloadedState: {
        ...signedInState(),
        profile: { ...initialProfileState, status: 'loading' },
      },
    });
    expect(loading.getByLabelText(accountTitle)).toBeTruthy();
    const blank = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      profileApi: idleProfileApi({
        read: jest.fn(async () => {
          throw new Error('');
        }),
      }),
      preloadedState: signedInState(),
    });
    expect(await blank.findByText('Something went wrong')).toBeTruthy();
  });

  it('switches the look and remembers it', async () => {
    const setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(jest.fn());
    const view = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      preloadedState: signedInState(),
    });
    const dark = await view.findByLabelText(themeLabels.dark);
    expect(view.getByLabelText(themeLabels.system)).toBeSelected();
    fireEvent.press(dark);
    expect(view.getByLabelText(themeLabels.dark)).toBeSelected();
    expect(setColorScheme).toHaveBeenLastCalledWith('dark');
    expect(savedThemeChoice()).toBe('dark');
    setColorScheme.mockRestore();
  });

  it('shows Allowed when the phone has granted notifications', async () => {
    const listeners: ((state: string) => void)[] = [];
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'change') listeners.push(listener as (state: string) => void);
      return { remove };
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const notifications = require('expo-notifications') as typeof import('expo-notifications');
    jest.mocked(notifications.getPermissionsAsync).mockResolvedValue({
      status: 'granted',
      canAskAgain: true,
    } as never);
    const view = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      preloadedState: signedInState(),
    });
    expect(await view.findByLabelText(`${notificationsRow}. ${allowedLabel}`)).toBeTruthy();
    await act(async () => {
      listeners.forEach((listener) => listener('background'));
      listeners.forEach((listener) => listener('active'));
    });
    view.unmount();
    expect(remove).toHaveBeenCalled();
    let finish: (value: unknown) => void = () => undefined;
    jest.mocked(notifications.getPermissionsAsync).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }) as never,
    );
    const pending = renderWithStore(<AccountScreen onBack={jest.fn()} onOpen={jest.fn()} />, {
      preloadedState: signedInState(),
    });
    pending.unmount();
    finish({ status: 'granted', canAskAgain: true });
    await act(async () => {
      await Promise.resolve();
    });
  });
});
