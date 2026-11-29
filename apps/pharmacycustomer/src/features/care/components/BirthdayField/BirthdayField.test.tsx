import { fireEvent } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  chooseDate,
  closeBirthday,
  nextMonth,
  nextYear,
  previousMonth,
  previousYear,
} from '../../utils/copy';
import { BirthdayField } from './BirthdayField';

const today = '2026-11-15';

describe('BirthdayField', () => {
  it('opens a calendar, moves by month and year, and chooses a day', () => {
    const onChange = jest.fn();
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="" onChange={onChange} today={today} />,
    );
    expect(view.getByText(chooseDate)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Birthday'));
    expect(view.getByText('November 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText(nextMonth));
    fireEvent.press(view.getByLabelText(nextYear));
    expect(view.getByText('November 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText(previousMonth));
    expect(view.getByText('October 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText(previousYear));
    expect(view.getByText('October 2025')).toBeTruthy();
    fireEvent.press(view.getByLabelText(nextYear));
    fireEvent.press(view.getByLabelText(nextMonth));
    expect(view.getByText('November 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText('16 November 2026'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(view.getByLabelText('2 November 2026'));
    expect(onChange).toHaveBeenCalledWith('2026-11-02');
  });

  it('shows a saved birthday and can close without choosing', () => {
    const onChange = jest.fn();
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="1900-01-02" onChange={onChange} today={today} />,
    );
    expect(view.getByText('2 Jan 1900')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Birthday'));
    expect(view.getByText('January 1900')).toBeTruthy();
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    expect(view.queryByText('January 1900')).toBeNull();
    fireEvent.press(view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(previousMonth));
    fireEvent.press(view.getByLabelText(previousYear));
    expect(view.getByText('January 1900')).toBeTruthy();
    fireEvent.press(view.getByLabelText(closeBirthday));
    expect(onChange).not.toHaveBeenCalled();
    expect(view.queryByText('January 1900')).toBeNull();
  });

  it('uses the current month when no day is fixed', () => {
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="" onChange={() => undefined} />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    expect(view.getByText(new RegExp(String(new Date().getFullYear())))).toBeTruthy();
  });

  it('falls back when the stored value is not a date', () => {
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="bad" onChange={() => undefined} today="bad" />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    expect(view.getByText('January 1900')).toBeTruthy();
    fireEvent.press(view.getByLabelText(nextMonth));
    expect(view.getByText('January 1900')).toBeTruthy();
  });
});
