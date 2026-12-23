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
export const earliestBirthday = `${earliestBirthdayYear}-01-01`;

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

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function formatCourseDate(value: string): string | null {
  const parsed = parseIso(value);
  if (!parsed) return null;
  const date = new Date(parsed.year, parsed.month - 1, parsed.day);
  return `${weekdays[date.getDay()]}, ${parsed.day} ${monthShort[parsed.month - 1]} ${parsed.year}`;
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

export function decadeStart(year: number): number {
  return Math.floor(year / 10) * 10;
}

export function decadeYears(start: number): number[] {
  const years: number[] = [];
  for (let year = start - 1; year <= start + 10; year += 1) years.push(year);
  return years;
}

export function decadeLabel(start: number): string {
  return `${start} – ${start + 9}`;
}

export function yearAllowed(year: number, minimum: string | null, maximum: string | null): boolean {
  for (let month = 1; month <= 12; month += 1) {
    if (canShowMonth(year, month, minimum, maximum)) return true;
  }
  return false;
}

export function decadeAllowed(
  start: number,
  minimum: string | null,
  maximum: string | null,
): boolean {
  for (let year = start; year <= start + 9; year += 1) {
    if (yearAllowed(year, minimum, maximum)) return true;
  }
  return false;
}

export function monthInYear(
  year: number,
  month: number,
  minimum: string | null,
  maximum: string | null,
): number {
  if (canShowMonth(year, month, minimum, maximum)) return month;
  for (let delta = 1; delta < 12; delta += 1) {
    if (month - delta >= 1 && canShowMonth(year, month - delta, minimum, maximum))
      return month - delta;
    if (month + delta <= 12 && canShowMonth(year, month + delta, minimum, maximum))
      return month + delta;
  }
  return month;
}

export function canShowMonth(
  year: number,
  month: number,
  minimum: string | null,
  maximum: string | null,
): boolean {
  if (minimum !== null && parseIso(minimum) === null) return false;
  if (maximum !== null && parseIso(maximum) === null) return false;
  const first = toIso({ year, month, day: 1 });
  const last = toIso({ year, month, day: daysInMonth(year, month) });
  if (minimum !== null && last < minimum) return false;
  if (maximum !== null && first > maximum) return false;
  return true;
}

export function dayBlocked(
  day: CalendarDay,
  minimum: string | null,
  maximum: string | null,
): boolean {
  const iso = toIso(day);
  return (minimum !== null && iso < minimum) || (maximum !== null && iso > maximum);
}

export function endsBeforeStart(startsOn: string, endsOn: string | null): boolean {
  if (endsOn === null || endsOn.length === 0) return false;
  if (!parseIso(startsOn) || !parseIso(endsOn)) return false;
  return endsOn < startsOn;
}
