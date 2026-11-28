import {
  canShowMonth,
  dayChoiceLabel,
  daysInMonth,
  formatBirthday,
  isFutureDay,
  localToday,
  monthCells,
  parseIso,
  shiftMonth,
  toIso,
} from './birthday';

describe('birthday calendar', () => {
  it('parses a real date and rejects a bad one', () => {
    expect(parseIso('1964-01-02')).toEqual({ year: 1964, month: 1, day: 2 });
    expect(parseIso('bad')).toBeNull();
    expect(parseIso('2026-13-01')).toBeNull();
    expect(parseIso('2026-02-30')).toBeNull();
    expect(formatBirthday('1964-01-02')).toBe('2 Jan 1964');
    expect(formatBirthday('nope')).toBeNull();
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

  it('stops at the current month and at the earliest year', () => {
    expect(canShowMonth(2026, 11, '2026-11-28')).toBe(true);
    expect(canShowMonth(2026, 12, '2026-11-28')).toBe(false);
    expect(canShowMonth(1899, 12, '2026-11-28')).toBe(false);
    expect(canShowMonth(2026, 11, 'bad')).toBe(false);
    expect(isFutureDay({ year: 2026, month: 11, day: 29 }, '2026-11-28')).toBe(true);
    expect(isFutureDay({ year: 2026, month: 11, day: 28 }, '2026-11-28')).toBe(false);
  });
});
