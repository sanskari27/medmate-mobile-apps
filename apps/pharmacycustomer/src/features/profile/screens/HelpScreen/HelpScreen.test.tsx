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
    expect(view.queryByText('Can I cancel an order?')).toBeNull();
    fireEvent.press(view.getByLabelText('How fast is delivery?'));
    expect(view.queryByText(/12–30 minutes/)).toBeNull();
    fireEvent.press(view.getByLabelText('How fast is delivery?'));
    expect(view.getByText(/12–30 minutes/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('What are the delivery charges?'));
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), 'needs a prescription');
    expect(view.getByLabelText('Delivery')).toHaveProp('accessibilityState', { selected: false });
    expect(view.getByText('What if a medicine needs a prescription?')).toBeTruthy();
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), 'zzzz');
    expect(view.queryByText('What if a medicine needs a prescription?')).toBeNull();
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(termsShort));
    expect(onPolicy).toHaveBeenCalled();
    expect(onTerms).toHaveBeenCalled();
  });

  it('has a question for every topic, and shows them all when a topic is tapped again', () => {
    const view = renderWithStore(
      <HelpScreen onBack={jest.fn()} onPolicy={jest.fn()} onTerms={jest.fn()} />,
    );
    const questions = () => view.queryAllByLabelText(/\?$/).length;
    const all = questions();
    let counted = 0;
    for (const topic of [
      'Orders',
      'Delivery',
      'Prescriptions',
      'Payments & refunds',
      'Offers',
      'Account & privacy',
    ]) {
      fireEvent.press(view.getByLabelText(topic));
      expect(questions()).toBeGreaterThan(0);
      counted += questions();
      fireEvent.press(view.getByLabelText(topic));
      expect(questions()).toBe(all);
    }
    expect(counted).toBe(all);
  });
});
