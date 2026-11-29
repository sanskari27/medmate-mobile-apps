export const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const monthShort = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const earliestBirthdayYear = 1900;

export type CalendarDay = { year: number; month: number; day: number };

export function localToday(now = new Date()): string {
  return toIso({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

export function parseIso(value: string): CalendarDay | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function toIso(day: CalendarDay): string {
  return `${day.year}-${pad(day.month)}-${pad(day.day)}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatBirthday(value: string): string | null {
  const parsed = parseIso(value);
  if (!parsed) return null;
  return `${parsed.day} ${monthShort[parsed.month - 1]} ${parsed.year}`;
}

export function dayChoiceLabel(day: CalendarDay): string {
  return `${day.day} ${monthNames[day.month - 1]} ${day.year}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function monthCells(year: number, month: number): (number | null)[] {
  const first = new Date(year, month - 1, 1).getDay();
  const blanks = (first + 6) % 7;
  const cells: (number | null)[] = Array.from({ length: blanks }, () => null);
  const count = daysInMonth(year, month);
  for (let day = 1; day <= count; day += 1) cells.push(day);
  while (cells.length < 42) cells.push(null);
  return cells;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

export function canShowMonth(year: number, month: number, today: string): boolean {
  const limit = parseIso(today);
  if (!limit) return false;
  if (year < earliestBirthdayYear) return false;
  if (year > limit.year) return false;
  if (year === limit.year && month > limit.month) return false;
  return true;
}

export function isFutureDay(day: CalendarDay, today: string): boolean {
  return toIso(day) > today;
}
