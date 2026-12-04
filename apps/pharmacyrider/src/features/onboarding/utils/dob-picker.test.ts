import {
  clampSelection,
  daysInMonth,
  formatPicked,
  isAfterToday,
  monthInFuture,
  pickerStart,
  yearChoices,
} from './dob-picker';

const today = new Date(2026, 11, 4);

describe('dob picker', () => {
  it('lists 121 years ending at today', () => {
    const years = yearChoices(today);
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(1906);
    expect(years).toHaveLength(121);
  });

  it('counts days, including a leap February', () => {
    expect(daysInMonth(1990, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(1990, 1)).toBe(31);
  });

  it('knows which dates are still ahead', () => {
    expect(isAfterToday(2026, 12, 5, today)).toBe(true);
    expect(isAfterToday(2026, 12, 4, today)).toBe(false);
    expect(monthInFuture(2026, 12, today)).toBe(false);
    expect(monthInFuture(2027, 1, today)).toBe(true);
    expect(monthInFuture(2026, 7, new Date(2026, 5, 15))).toBe(true);
    expect(monthInFuture(2026, 11, today)).toBe(false);
  });

  it('starts from a saved date, or thirty years ago', () => {
    expect(pickerStart('15/01/1990', today)).toEqual({ year: 1990, month: 1, day: 15 });
    expect(pickerStart('', today)).toEqual({ year: 1996, month: 12, day: 4 });
    expect(pickerStart('31/02/1990', today)).toEqual({ year: 1996, month: 12, day: 4 });
  });

  it('shortens a day that the month does not have, and pulls a future date back to today', () => {
    expect(clampSelection(1990, 2, 31, today)).toEqual({ year: 1990, month: 2, day: 28 });
    expect(clampSelection(2026, 12, 20, today)).toEqual({ year: 2026, month: 12, day: 4 });
    expect(formatPicked({ year: 1990, month: 1, day: 15 })).toBe('15/01/1990');
  });
});
