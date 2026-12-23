import {
  canShowMonth,
  decadeAllowed,
  decadeLabel,
  decadeStart,
  decadeYears,
  dayBlocked,
  dayChoiceLabel,
  daysInMonth,
  endsBeforeStart,
  formatBirthday,
  formatCourseDate,
  localToday,
  monthCells,
  monthInYear,
  parseIso,
  shiftMonth,
  toIso,
  yearAllowed,
} from './birthday';

describe('birthday calendar', () => {
  it('parses a real date and rejects a bad one', () => {
    expect(parseIso('1964-01-02')).toEqual({ year: 1964, month: 1, day: 2 });
    expect(parseIso('bad')).toBeNull();
    expect(parseIso('2026-13-01')).toBeNull();
    expect(parseIso('2026-02-30')).toBeNull();
    expect(formatBirthday('1964-01-02')).toBe('2 Jan 1964');
    expect(formatBirthday('nope')).toBeNull();
    expect(formatCourseDate('2026-12-23')).toBe('Wed, 23 Dec 2026');
    expect(formatCourseDate('nope')).toBeNull();
    expect(dayChoiceLabel({ year: 1964, month: 1, day: 2 })).toBe('2 January 1964');
    expect(toIso({ year: 1964, month: 1, day: 2 })).toBe('1964-01-02');
  });

  it('builds a Monday-first month and steps between months', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(monthCells(2026, 11)).toHaveLength(42);
    expect(monthCells(2021, 2)).toHaveLength(42);
    expect(monthCells(2026, 11)[0]).toBeNull();
    expect(monthCells(2026, 11).filter((day) => day === 1)).toEqual([1]);
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(localToday(new Date(2026, 10, 28))).toBe('2026-11-28');
  });

  it('lists years in range and keeps a month that year can show', () => {
    expect(decadeStart(2026)).toBe(2020);
    expect(decadeYears(2020)).toEqual([
      2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030,
    ]);
    expect(decadeLabel(2020)).toBe('2020 – 2029');
    expect(yearAllowed(2026, '1900-01-01', '2026-11-28')).toBe(true);
    expect(yearAllowed(2027, '1900-01-01', '2026-11-28')).toBe(false);
    expect(yearAllowed(1899, '1900-01-01', '2026-11-28')).toBe(false);
    expect(decadeAllowed(2020, '1900-01-01', '2026-11-28')).toBe(true);
    expect(decadeAllowed(2030, '1900-01-01', '2026-11-28')).toBe(false);
    expect(decadeAllowed(1890, '1900-01-01', '2026-11-28')).toBe(false);
    expect(monthInYear(2026, 11, '1900-01-01', '2026-11-28')).toBe(11);
    expect(monthInYear(2026, 12, '1900-01-01', '2026-11-28')).toBe(11);
    expect(monthInYear(2026, 1, '2026-11-10', null)).toBe(11);
    expect(monthInYear(2026, 6, '2026-11-10', '2026-11-20')).toBe(11);
    expect(monthInYear(1899, 1, '1900-01-01', '2026-11-28')).toBe(1);
    expect(monthInYear(1899, 12, '1900-01-01', '2026-11-28')).toBe(12);
  });

  it('stops at the current month and at the earliest year', () => {
    expect(canShowMonth(2026, 11, '1900-01-01', '2026-11-28')).toBe(true);
    expect(canShowMonth(2026, 12, '1900-01-01', '2026-11-28')).toBe(false);
    expect(canShowMonth(1899, 12, '1900-01-01', '2026-11-28')).toBe(false);
    expect(canShowMonth(2026, 11, '1900-01-01', 'bad')).toBe(false);
    expect(canShowMonth(2026, 11, 'bad', '2026-11-28')).toBe(false);
    expect(canShowMonth(2026, 12, null, null)).toBe(true);
    expect(dayBlocked({ year: 2026, month: 11, day: 29 }, '1900-01-01', '2026-11-28')).toBe(true);
    expect(dayBlocked({ year: 2026, month: 11, day: 28 }, '1900-01-01', '2026-11-28')).toBe(false);
    expect(dayBlocked({ year: 2026, month: 11, day: 9 }, '2026-11-10', null)).toBe(true);
  });

  it('flags an end before the start', () => {
    expect(endsBeforeStart('2026-12-23', null)).toBe(false);
    expect(endsBeforeStart('2026-12-23', '')).toBe(false);
    expect(endsBeforeStart('bad', '2026-12-22')).toBe(false);
    expect(endsBeforeStart('2026-12-23', 'bad')).toBe(false);
    expect(endsBeforeStart('2026-12-23', '2026-12-22')).toBe(true);
    expect(endsBeforeStart('2026-12-23', '2026-12-23')).toBe(false);
  });
});
