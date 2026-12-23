import type { IconName } from '@medmate/base-components';

import type {
  DoseSlot,
  DoseUnit,
  FamilyMember,
  FoodTiming,
  Relation,
  WeekDay,
} from '../types/care';

export const relations = [
  'mother',
  'father',
  'spouse',
  'son',
  'daughter',
  'brother',
  'sister',
  'grandmother',
  'grandfather',
  'other',
] as const;

export const conditionChoices = [
  { id: 'diabetes', label: 'Diabetes' },
  { id: 'high_bp', label: 'High BP' },
  { id: 'thyroid', label: 'Thyroid' },
  { id: 'asthma', label: 'Asthma' },
  { id: 'heart', label: 'Heart disease' },
  { id: 'cholesterol', label: 'Cholesterol' },
  { id: 'arthritis', label: 'Arthritis' },
] as const;

export const allergyChoices = [
  { id: 'penicillin', label: 'Penicillin' },
  { id: 'sulfa', label: 'Sulfa drugs' },
  { id: 'aspirin', label: 'Aspirin' },
  { id: 'painkillers', label: 'Painkillers' },
] as const;

export const dosePresets: { label: string; amount: number; unit: DoseUnit }[] = [
  { label: '1 tablet', amount: 1, unit: 'tablet' },
  { label: '2 tablets', amount: 2, unit: 'tablet' },
  { label: '½ tablet', amount: 0.5, unit: 'tablet' },
  { label: '1 capsule', amount: 1, unit: 'capsule' },
  { label: '5 ml', amount: 5, unit: 'ml' },
  { label: '10 ml', amount: 10, unit: 'ml' },
];

export const timePresets = [
  { label: 'Morning 8:00 am', value: '08:00' },
  { label: 'Afternoon 1:00 pm', value: '13:00' },
  { label: 'Evening 6:00 pm', value: '18:00' },
  { label: 'Night 8:00 pm', value: '20:00' },
] as const;

export const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export const durationChoices = [
  { id: '5', label: '5 days', days: 5 },
  { id: '7', label: '1 week', days: 7 },
  { id: '14', label: '2 weeks', days: 14 },
  { id: '30', label: '1 month', days: 30 },
  { id: '90', label: '3 months', days: 90 },
  { id: 'ongoing', label: 'Ongoing', days: null },
] as const;

const relationNames: Record<Relation, string> = {
  self: 'You',
  mother: 'Mother',
  father: 'Father',
  spouse: 'Spouse',
  son: 'Son',
  daughter: 'Daughter',
  brother: 'Brother',
  sister: 'Sister',
  grandmother: 'Grandmother',
  grandfather: 'Grandfather',
  other: 'Someone else',
};

export function relationLabel(relation: string): string {
  if (relation in relationNames) return relationNames[relation as Relation];
  return relation;
}

export function chipInitial(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) return '?';
  return trimmed.charAt(0).toUpperCase();
}

export function avatarInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  const first = parts[0];
  if (first === undefined) return '?';
  const second = parts[1];
  if (second === undefined) return chipInitial(first);
  return `${chipInitial(first)}${chipInitial(second)}`;
}

export function slotIcon(slot: DoseSlot): IconName {
  if (slot === 'morning') return 'bolt';
  if (slot === 'afternoon') return 'clock';
  if (slot === 'evening') return 'star';
  return 'bell';
}

export function slotTitle(slot: DoseSlot): string {
  if (slot === 'morning') return 'Morning';
  if (slot === 'afternoon') return 'Afternoon';
  if (slot === 'evening') return 'Evening';
  return 'Night';
}

export function groupTaken(taken: number, total: number): string {
  return `${taken} of ${total} taken`;
}

export function progressSentence(taken: number, total: number): string {
  return `${taken} of ${total} doses taken`;
}

export function nextDose(next: string | null): string | null {
  if (next === null || next.length === 0) return null;
  return `Next: ${next}`;
}

export function weekCount(
  days: { complete: boolean; today: boolean; total: number }[],
): string | null {
  const earlier = days.filter((day) => !day.today && day.total > 0);
  if (earlier.length === 0) return null;
  const complete = earlier.filter((day) => day.complete).length;
  return `${complete} of ${earlier.length} days complete`;
}

export function dayHeading(day: { weekday: string; today: boolean }): string {
  if (day.today) return 'Today';
  return day.weekday;
}

export function dayStatus(day: WeekDay, today: string): string {
  if (day.total === 0) return 'no doses';
  if (day.complete) return 'all doses taken';
  if (day.date < today && day.percent === 0) return 'missed';
  return `${day.percent}% taken`;
}

export function choiceLabel(id: string, choices: readonly { id: string; label: string }[]): string {
  return choices.find((choice) => choice.id === id)?.label ?? id;
}

export function memberLine(member: FamilyMember): string {
  const relation = relationLabel(member.relation);
  if (member.relation === 'self') {
    const medicines =
      member.medicineCount === 1 ? '1 medicine' : `${member.medicineCount} medicines`;
    const doses = `${member.dosesTakenToday}/${member.dosesToday} doses today`;
    if (member.ageYears === null) return `${medicines} · ${doses}`;
    return `${member.ageYears} yrs · ${medicines} · ${doses}`;
  }
  if (member.ageYears === null) return relation;
  return `${relation} · ${member.ageYears} yrs`;
}

export function medicineCountLine(count: number): string {
  if (count === 0) return 'No medicines yet';
  if (count === 1) return '1 medicine';
  return `${count} medicines`;
}

export function consentCopy(relation: string): string {
  if (relation === 'other') return 'They know I am adding their health details';
  return `My ${relationLabel(relation).toLowerCase()} knows I am adding their health details`;
}

export function supplyDays(
  stock: number,
  unitsPerDose: number,
  weekdays: string,
  times: number,
): number {
  if (unitsPerDose <= 0 || times <= 0) return 0;
  const dosesLeft = Math.floor(stock / unitsPerDose);
  const daysOn = weekdays.split('').filter((bit) => bit === '1').length;
  const perWeek = daysOn * times;
  if (perWeek === 0) return 0;
  return Math.floor((dosesLeft * 7) / perWeek);
}

export function supplySentence(days: number): string {
  const label = days === 1 ? '1 day' : `${days} days`;
  return `Lasts about ${label}`;
}

export function endDate(startsOn: string, days: number | null): string | null {
  if (days === null) return null;
  const start = new Date(`${startsOn}T00:00:00`);
  start.setDate(start.getDate() + days - 1);
  const month = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return `${start.getFullYear()}-${month}-${day}`;
}

export function toggleWeekday(weekdays: string, index: number): string {
  const bits = weekdays.split('');
  const current = bits[index];
  if (current === undefined) return weekdays;
  bits[index] = current === '1' ? '0' : '1';
  const next = bits.join('');
  if (!next.includes('1')) return weekdays;
  return next;
}

export function toggleTime(times: string[], value: string): string[] {
  if (times.includes(value)) return times.filter((time) => time !== value);
  if (times.length >= 6) return times;
  return [...times, value].sort();
}

export function doseMatches(
  amount: number,
  unit: DoseUnit,
  preset: { amount: number; unit: DoseUnit },
): boolean {
  return preset.amount === amount && preset.unit === unit;
}

export function foodLabel(food: FoodTiming): string {
  if (food === 'before') return 'Before food';
  if (food === 'after') return 'After food';
  return 'Any time';
}

export function summarySentence(
  name: string,
  amount: number,
  unit: DoseUnit,
  times: string[],
  food: FoodTiming,
): string {
  const dose =
    dosePresets.find((preset) => doseMatches(amount, unit, preset))?.label ?? `${amount} ${unit}`;
  const when = times
    .map((time) => timePresets.find((preset) => preset.value === time)?.label ?? time)
    .join(', ');
  return `${name}: ${dose} · ${when} · ${foodLabel(food)}`;
}

export function issuedLabel(source: string, issuedOn: string): string {
  const date = new Date(`${issuedOn}T00:00:00`);
  const month = date.toLocaleString('en-GB', { month: 'short' });
  return `From ${source}, ${date.getDate()} ${month}`;
}

export function confirmLabel(count: number): string {
  const medicines = count === 1 ? '1 medicine' : `${count} medicines`;
  return `Confirm ${medicines} and start reminders`;
}

export function unitsPerDoseLabel(amount: number): string {
  return String(amount);
}
