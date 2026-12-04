import { toIsoDate } from './draft';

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

export type DobSelection = { year: number; month: number; day: number };

export function yearChoices(today: Date): number[] {
  const end = today.getFullYear();
  const years: number[] = [];
  for (let year = end; year >= end - 120; year -= 1) years.push(year);
  return years;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function isAfterToday(year: number, month: number, day: number, today: Date): boolean {
  const picked = new Date(year, month - 1, day).getTime();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return picked > end;
}

export function monthInFuture(year: number, month: number, today: Date): boolean {
  return (
    year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth() + 1)
  );
}

export function pickerStart(dob: string, today: Date): DobSelection {
  const iso = toIsoDate(dob);
  if (!iso) {
    return clampSelection(today.getFullYear() - 30, today.getMonth() + 1, today.getDate(), today);
  }
  const [year, month, day] = iso.split('-').map(Number);
  return clampSelection(year, month, day, today);
}

export function clampSelection(
  year: number,
  month: number,
  day: number,
  today: Date,
): DobSelection {
  const nextDay = Math.min(day, daysInMonth(year, month));
  if (isAfterToday(year, month, nextDay, today)) {
    return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
  }
  return { year, month, day: nextDay };
}

export function formatPicked(selection: DobSelection): string {
  const month = String(selection.month).padStart(2, '0');
  const day = String(selection.day).padStart(2, '0');
  return `${day}/${month}/${selection.year}`;
}
