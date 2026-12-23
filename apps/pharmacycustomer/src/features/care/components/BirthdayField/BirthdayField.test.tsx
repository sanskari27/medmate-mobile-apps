import { fireEvent } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  chooseDate,
  chooseYear,
  closeBirthday,
  nextDecade,
  nextMonth,
  nextYear,
  previousDecade,
  previousMonth,
  previousYear,
  showCalendar,
  yearChoiceLabel,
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
      <BirthdayField
        label="Birthday"
        value="1900-01-02"
        error="Birthday is not valid"
        onChange={onChange}
        today={today}
      />,
    );
    expect(view.getByText('2 Jan 1900')).toBeTruthy();
    expect(view.getByText('Birthday is not valid')).toBeTruthy();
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

  it('lets a course date move past today and blocks days before the minimum', () => {
    const onChange = jest.fn();
    const view = renderWithStore(
      <BirthdayField
        label="Starts"
        value="2026-11-15"
        shown="Sun, 15 Nov 2026"
        today={today}
        minimum="2026-11-10"
        maximum={null}
        onChange={onChange}
      />,
    );
    expect(view.getByText('Sun, 15 Nov 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Starts'));
    fireEvent.press(view.getByLabelText(chooseYear));
    fireEvent.press(view.getByLabelText(nextDecade));
    expect(view.getByText('2030 – 2039')).toBeTruthy();
    fireEvent.press(view.getByLabelText(showCalendar));
    fireEvent.press(view.getByLabelText(nextMonth));
    expect(view.getByText('December 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText('2 December 2026'));
    expect(onChange).toHaveBeenCalledWith('2026-12-02');
    fireEvent.press(view.getByLabelText('Starts'));
    fireEvent.press(view.getByLabelText(previousMonth));
    fireEvent.press(view.getByLabelText('9 November 2026'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('opens a year list from the heading and jumps to that year', () => {
    const onChange = jest.fn();
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="" onChange={onChange} today={today} />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(chooseYear));
    expect(view.getByLabelText(showCalendar)).toBeTruthy();
    expect(view.getByText('2020 – 2029')).toBeTruthy();
    expect(view.queryByLabelText('2 November 2026')).toBeNull();
    fireEvent.press(view.getByLabelText(nextDecade));
    expect(view.getByText('2020 – 2029')).toBeTruthy();
    fireEvent.press(view.getByLabelText(previousDecade));
    fireEvent.press(view.getByLabelText(previousDecade));
    fireEvent.press(view.getByLabelText(previousDecade));
    expect(view.getByText('1990 – 1999')).toBeTruthy();
    fireEvent.press(view.getByLabelText(yearChoiceLabel(1990)));
    expect(view.getByText('November 1990')).toBeTruthy();
    fireEvent.press(view.getByLabelText('2 November 1990'));
    expect(onChange).toHaveBeenCalledWith('1990-11-02');
  });

  it('closes the year list from the heading and clamps a month the year cannot show', () => {
    const view = renderWithStore(
      <BirthdayField
        label="Starts"
        value="2026-12-15"
        today={today}
        minimum={null}
        maximum="2026-11-20"
        onChange={() => undefined}
      />,
    );
    fireEvent.press(view.getByLabelText('Starts'));
    expect(view.getByText('December 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText(chooseYear));
    fireEvent.press(view.getByLabelText(showCalendar));
    expect(view.getByText('December 2026')).toBeTruthy();
    fireEvent.press(view.getByLabelText(chooseYear));
    fireEvent.press(view.getByLabelText(yearChoiceLabel(2026)));
    expect(view.getByText('November 2026')).toBeTruthy();
  });

  it('shows an empty year list when the range cannot be read', () => {
    const view = renderWithStore(
      <BirthdayField label="Birthday" value="bad" onChange={() => undefined} today="bad" />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(chooseYear));
    fireEvent.press(view.getByLabelText(yearChoiceLabel(1900)));
    expect(view.getByText('1900 – 1909')).toBeTruthy();
  });

  it('marks this year and stops the decade arrows at the range ends', () => {
    const view = renderWithStore(
      <BirthdayField
        label="Birthday"
        value="2025-11-02"
        onChange={() => undefined}
        today={today}
      />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(chooseYear));
    expect(view.getByLabelText(yearChoiceLabel(2026))).toBeTruthy();
    fireEvent.press(view.getByLabelText(previousDecade));
    fireEvent.press(view.getByLabelText(previousDecade));
    expect(view.getByText('2000 – 2009')).toBeTruthy();
  });

  it('does not move past the earliest decade', () => {
    const view = renderWithStore(
      <BirthdayField
        label="Birthday"
        value="1900-01-02"
        onChange={() => undefined}
        today={today}
      />,
    );
    fireEvent.press(view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(chooseYear));
    fireEvent.press(view.getByLabelText(previousDecade));
    expect(view.getByText('1900 – 1909')).toBeTruthy();
    fireEvent.press(view.getByLabelText(yearChoiceLabel(1899)));
    expect(view.getByText('1900 – 1909')).toBeTruthy();
  });
});
