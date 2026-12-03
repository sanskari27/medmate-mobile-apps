import type { ReactElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  codeNotice,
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

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderLogin(ui: ReactElement = <LoginScreen />) {
  return render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
}

describe('LoginScreen', () => {
  it('shows the rider pitch and keeps an incomplete number from requesting a code', () => {
    renderLogin();
    expect(screen.getByRole('header')).toBeTruthy();
    expect(screen.getByText('Mate')).toBeTruthy();
    expect(screen.getByText(riderEyebrow)).toBeTruthy();
    expect(screen.getByText(riderHeadingLead)).toBeTruthy();
    expect(screen.getByText(riderHeadingRest)).toBeTruthy();
    expect(screen.getByText(riderBody)).toBeTruthy();
    for (const benefit of riderBenefits) {
      expect(screen.getByText(benefit.title)).toBeTruthy();
      expect(screen.getByText(benefit.body)).toBeTruthy();
    }
    expect(screen.getByText(signInHeading)).toBeTruthy();
    expect(screen.getByText(phoneHint)).toBeTruthy();
    expect(screen.queryByText('Enter an Indian mobile number')).toBeNull();

    fireEvent.press(screen.getByLabelText(languageLabel));
    expect(screen.getByLabelText(languageLabel)).toBeTruthy();

    const input = screen.getByLabelText(phoneLabel);
    expect(input.props.value).toBe('');
    fireEvent(input, 'submitEditing');
    expect(screen.queryByText(/We'll send a 6-digit code/)).toBeNull();

    fireEvent.changeText(input, '98450');
    expect(screen.getByLabelText(phoneLabel).props.value).toBe('98450');
    fireEvent.press(screen.getByLabelText(getCodeLabel));
    expect(screen.queryByText(/We'll send a 6-digit code/)).toBeNull();
  });

  it('rejects a 10-digit number that is not an Indian mobile', () => {
    renderLogin();
    fireEvent.changeText(screen.getByLabelText(phoneLabel), '5845012345');
    expect(screen.getByText('Enter an Indian mobile number')).toBeTruthy();
    fireEvent.press(screen.getByLabelText(getCodeLabel));
    expect(screen.queryByText(/We'll send a 6-digit code/)).toBeNull();
  });

  it('accepts an Indian mobile', () => {
    renderLogin();
    fireEvent.changeText(screen.getByLabelText(phoneLabel), '98 450-12345999');
    const input = screen.getByLabelText(phoneLabel);
    expect(input.props.value).toBe(formatNational('9845012345'));

    fireEvent.press(screen.getByLabelText(getCodeLabel));
    expect(screen.getByText(codeNotice(formatNational('9845012345')))).toBeTruthy();

    fireEvent.changeText(input, '9845012346');
    expect(screen.queryByText(codeNotice(formatNational('9845012345')))).toBeNull();
  });
});
