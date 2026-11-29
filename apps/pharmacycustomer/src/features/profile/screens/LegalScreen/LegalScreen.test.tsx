import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  deleteAccount,
  deleteYourAccount,
  helpRow,
  keepAccount,
  onThisPage,
  paymentsAndRefunds,
  privacyPolicy,
} from '../../utils/copy';
import { LegalScreen } from './LegalScreen';

describe('LegalScreen', () => {
  it('opens the other policies and deletes from terms', () => {
    const onOpen = jest.fn();
    const onHelp = jest.fn();
    const onDelete = jest.fn();
    const view = renderWithStore(
      <LegalScreen
        document="terms"
        onBack={jest.fn()}
        onOpen={onOpen}
        onHelp={onHelp}
        onDelete={onDelete}
      />,
    );
    fireEvent.press(view.getByLabelText(onThisPage));
    expect(view.getByText('01 What MedMate is')).toBeTruthy();
    fireEvent.press(view.getByLabelText(onThisPage));
    fireEvent.press(view.getByLabelText(helpRow));
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(paymentsAndRefunds));
    fireEvent.press(view.getByLabelText(deleteYourAccount));
    fireEvent.press(view.getByLabelText(keepAccount));
    fireEvent.press(view.getByLabelText(deleteYourAccount));
    fireEvent.press(view.getByLabelText(deleteAccount));
    expect(onHelp).toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledWith('privacy');
    expect(onOpen).toHaveBeenCalledWith('payments');
    expect(onDelete).toHaveBeenCalled();
  });

  it('shows privacy and payments', () => {
    const privacy = renderWithStore(
      <LegalScreen
        document="privacy"
        onBack={jest.fn()}
        onOpen={jest.fn()}
        onHelp={jest.fn()}
        onDelete={jest.fn()}
      />,
    );
    expect(privacy.getByText('What we keep')).toBeTruthy();
    fireEvent.press(privacy.getByLabelText('Terms and Conditions'));
    const payments = renderWithStore(
      <LegalScreen
        document="payments"
        onBack={jest.fn()}
        onOpen={jest.fn()}
        onHelp={jest.fn()}
        onDelete={jest.fn()}
      />,
    );
    expect(payments.getByText('How you pay')).toBeTruthy();
    fireEvent.press(payments.getByLabelText(privacyPolicy));
  });
});
