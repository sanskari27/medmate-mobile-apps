import { fireEvent, render } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { cancelDateLabel, closeDateLabel, dobPlaceholder, setDateLabel } from '../../utils/copy';
import { DobField } from './DobField';

const today = new Date(2026, 5, 15);

describe('DobField', () => {
  it('picks a date, skips future months and days, and can close', () => {
    const onChange = jest.fn();
    const view = render(
      <DobField label="Date of birth" value="" today={today} onChange={onChange} />,
    );
    expect(view.getByText(dobPlaceholder)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('Year 2026'));
    fireEvent.press(view.getByLabelText('July'));
    expect(view.getByLabelText('June').props.accessibilityState.selected).toBe(true);
    fireEvent.press(view.getByLabelText('Day 20'));
    fireEvent.press(view.getByLabelText('Day 15'));
    fireEvent.press(view.getByLabelText(setDateLabel));
    expect(onChange).toHaveBeenCalledWith('15/06/2026');
    expect(view.queryByText(yearHeading)).toBeNull();

    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    expect(view.queryByLabelText(setDateLabel)).toBeNull();
  });

  it('shows a saved date, shortens 31 February, and cancels', () => {
    const onChange = jest.fn();
    const view = render(
      <DobField label="Date of birth" value="31/01/1990" today={today} onChange={onChange} />,
    );
    expect(view.getByText('31/01/1990')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText('February'));
    expect(view.getByLabelText('Day 28').props.accessibilityState.selected).toBe(true);
    fireEvent.press(view.getByLabelText(closeDateLabel));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(view.getByLabelText('Date of birth'));
    fireEvent.press(view.getByLabelText(cancelDateLabel));
    expect(onChange).not.toHaveBeenCalled();
    expect(view.getByText('31/01/1990')).toBeTruthy();
  });

  it('shows a field error', () => {
    const view = render(
      <DobField
        label="Date of birth"
        value=""
        today={today}
        error="Date of birth is required"
        onChange={jest.fn()}
      />,
    );
    expect(view.getByText('Date of birth is required')).toBeTruthy();
  });
});

const yearHeading = 'Year';
