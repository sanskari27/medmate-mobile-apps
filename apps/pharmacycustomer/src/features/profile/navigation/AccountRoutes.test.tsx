import { fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Share } from 'react-native';

import { initialAddressState } from '../../address/store/address.slice';
import { renderWithStore, signedInState } from '../../../../test/render';
import { profileLabel } from '../../home/utils/copy';
import { cartBack, checkoutTitle } from '../../home/utils/copy';
import { DashboardScreen } from '../../dashboard/screens/DashboardScreen/DashboardScreen';
import { addressBack } from '../../address/utils/copy';
import {
  accountBack,
  accountTitle,
  editProfile,
  editProfileTitle,
  deleteAccount,
  deleteYourAccount,
  keepAccount,
  helpRow,
  partnerRow,
  privacyPolicy,
  privacyRow,
  referAndEarn,
  savedAddresses,
  savedSync,
  termsAndConditions,
  termsShort,
} from '../utils/copy';

describe('account routes', () => {
  it('opens the account section from home', async () => {
    jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    const view = renderWithStore(
      <NavigationContainer>
        <DashboardScreen />
      </NavigationContainer>,
      {
        preloadedState: {
          ...signedInState(),
          address: { ...initialAddressState, status: 'ready' },
        },
      },
    );
    fireEvent.press(await view.findByLabelText(profileLabel));
    expect(await view.findByText(accountTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText(profileLabel));
    fireEvent.press(view.getByLabelText(editProfile));
    expect(await view.findByText(editProfileTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(savedSync));
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(
      view.getByLabelText(`${privacyRow}. Permissions, consents, and deleting your data`),
    );
    fireEvent.press(
      view.getByLabelText('Correct my details. Edit your name, birthday and health details'),
    );
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(termsAndConditions));
    fireEvent.press(view.getByLabelText(helpRow));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(`${referAndEarn}. You both get ₹100 off`));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(`${referAndEarn}. You both get ₹100 off`));
    fireEvent.press(view.getByLabelText('MedMate Money balance ₹0'));
    await waitFor(() => expect(view.getByText(checkoutTitle)).toBeTruthy());
    fireEvent.press(view.getByLabelText(cartBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(await view.findByLabelText(profileLabel));
    fireEvent.press(view.getByLabelText(`${helpRow}. FAQs and order help`));
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(termsShort));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(`${partnerRow}. List your pharmacy on MedMate`));
    fireEvent.press(view.getByLabelText(accountBack));
    fireEvent.press(view.getByLabelText(`${savedAddresses}. 0 saved`));
    expect(await view.findByLabelText(addressBack)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addressBack));
    expect(await view.findByText(accountTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(termsAndConditions));
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(deleteYourAccount));
    fireEvent.press(view.getByLabelText(keepAccount));
    fireEvent.press(view.getByLabelText(deleteYourAccount));
    fireEvent.press(view.getByLabelText(deleteAccount));
    await waitFor(() => expect(view.store.getState().auth.status).toBe('signedOut'));
  }, 20000);
});
