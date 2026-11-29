import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import { helpSearch, privacyPolicy, termsShort } from '../../utils/copy';
import { HelpScreen } from './HelpScreen';

describe('HelpScreen', () => {
  it('filters questions and opens policies', () => {
    const onPolicy = jest.fn();
    const onTerms = jest.fn();
    const view = renderWithStore(
      <HelpScreen onBack={jest.fn()} onPolicy={onPolicy} onTerms={onTerms} />,
    );
    fireEvent.press(view.getByLabelText('Delivery'));
    fireEvent.press(view.getByLabelText('How fast is delivery?'));
    expect(view.queryByText(/12–30 minutes/)).toBeNull();
    fireEvent.press(view.getByLabelText('How fast is delivery?'));
    expect(view.getByText(/12–30 minutes/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('What are the delivery charges?'));
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), 'doctor');
    expect(view.getByText('How does the doctor call work?')).toBeTruthy();
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), 'zzzz');
    expect(view.queryByText('How does the doctor call work?')).toBeNull();
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(termsShort));
    expect(onPolicy).toHaveBeenCalled();
    expect(onTerms).toHaveBeenCalled();
  });
});
