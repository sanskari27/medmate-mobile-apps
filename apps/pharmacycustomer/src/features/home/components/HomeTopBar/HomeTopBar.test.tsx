import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  alertsLabel,
  placeSummary,
  profileLabel,
  rupee,
  walletAction,
  walletLabel,
} from '../../utils/copy';
import { HomeTopBar } from './HomeTopBar';

describe('HomeTopBar', () => {
  it('shows the wordmark, a blank wallet, and no initials without a name', () => {
    const onAddressPress = jest.fn();
    const view = renderWithStore(
      <HomeTopBar
        name=""
        balance={null}
        addressLabel="Choose address"
        addressLine="   "
        addressActionLabel="Choose address"
        onAddressPress={onAddressPress}
      />,
    );
    expect(view.getByText('MedMate')).toBeTruthy();
    expect(view.getByText('Choose address')).toBeTruthy();
    expect(view.queryByText(rupee(0))).toBeNull();
    expect(view.queryByText('P')).toBeNull();
    fireEvent.press(view.getByLabelText(walletLabel));
    fireEvent.press(view.getByLabelText(alertsLabel));
    fireEvent.press(view.getByLabelText(profileLabel));
    fireEvent.press(view.getByLabelText('Choose address'));
    expect(onAddressPress).toHaveBeenCalledTimes(1);

    const blank = renderWithStore(
      <HomeTopBar
        name="   "
        balance={null}
        addressLabel="Home"
        addressLine="Flat 302"
        addressActionLabel="Deliver to Home"
        onAddressPress={jest.fn()}
      />,
    );
    expect(blank.queryByText('P')).toBeNull();
  });

  it('uses the initials of the name and the wallet balance', () => {
    const onAddressPress = jest.fn();
    const onProfile = jest.fn();
    const onWallet = jest.fn();
    const view = renderWithStore(
      <HomeTopBar
        name="Ada Rao"
        balance={15}
        onProfile={onProfile}
        onWallet={onWallet}
        addressLabel="Home"
        addressLine="Flat 302, Sri Sai Residency"
        addressActionLabel="Deliver to Home"
        onAddressPress={onAddressPress}
      />,
    );
    expect(view.getByText('AR')).toBeTruthy();
    expect(view.getByText(rupee(15))).toBeTruthy();
    expect(view.getByText(placeSummary('Home', 'Flat 302, Sri Sai Residency'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(walletAction(15)));
    fireEvent.press(view.getByLabelText(profileLabel));
    fireEvent.press(view.getByLabelText('Deliver to Home'));
    expect(onWallet).toHaveBeenCalledTimes(1);
    expect(onProfile).toHaveBeenCalledTimes(1);
    expect(onAddressPress).toHaveBeenCalledTimes(1);
  });
});
