import { fireEvent, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';

import { renderWithStore, signedInState } from '../../../../../test/render';
import { initialHomeState } from '../../../home/store/home.slice';
import { initialProfileState } from '../../store/profile.slice';
import { copyCode, copyMessage, inviteAction, referralTerms, yourCode } from '../../utils/copy';
import { ReferScreen } from './ReferScreen';

describe('ReferScreen', () => {
  it('shares the code and opens checkout', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    const onCheckout = jest.fn();
    const view = renderWithStore(<ReferScreen onBack={jest.fn()} onCheckout={onCheckout} />, {
      preloadedState: {
        ...signedInState(),
        home: { ...initialHomeState, balance: null },
        profile: initialProfileState,
      },
    });
    expect(view.getByText(yourCode)).toBeTruthy();
    await waitFor(() => expect(view.getByText('ABCD2345')).toBeTruthy());
    fireEvent.press(view.getByLabelText(copyCode));
    fireEvent.press(view.getByLabelText(copyMessage));
    fireEvent.press(view.getByLabelText(inviteAction));
    fireEvent.press(view.getByLabelText(referralTerms));
    expect(view.getByText(/health products in a first order/)).toBeTruthy();
    fireEvent.press(view.getByLabelText(referralTerms));
    fireEvent.press(view.getByLabelText('MedMate Money balance ₹0'));
    expect(onCheckout).toHaveBeenCalled();
    expect(share).toHaveBeenCalled();
    share.mockRestore();
  });
});
