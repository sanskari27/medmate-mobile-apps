import {
  doseAlarmIdPrefix,
  type PlannedDoseAlarm as ServiceDoseAlarm,
} from '../../../services/notifications/dose-alarms';
import type { Dose, Medicine } from '../types/care';
import { dosePresets, doseMatches, foodLabel } from './care';

/** iOS keeps at most 64 pending local notifications. */
export const maxPendingDoseAlarms = 64;

export type PlannedDoseAlarm = ServiceDoseAlarm & {
  /** Next fire used only to pick the soonest 64. */
  nextAt: number;
};

export type BoardDoseRow = Pick<Dose, 'id' | 'medicineId' | 'name' | 'detail' | 'time' | 'status'>;

/** Monday-first bit index 0 → Expo/iOS weekday where 1 is Sunday. */
export function expoWeekday(mondayFirstIndex: number): number {
  if (mondayFirstIndex < 0 || mondayFirstIndex > 6) return 1;
  return ((mondayFirstIndex + 1) % 7) + 1;
}

export function parseClock(time: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (match === null) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

/** Asia/Kolkata wall clock as an absolute instant. */
export function kolkataInstant(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const clock = parseClock(time);
  if (clock === null) return null;
  return new Date(
    `${date}T${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}:00+05:30`,
  );
}

export function addKolkataDays(date: string, days: number): string {
  const start = kolkataInstant(date, '00:00');
  if (start === null) return date;
  const next = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  return kolkataDateString(next);
}

export function kolkataDateString(instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (year === undefined || month === undefined || day === undefined) {
    return instant.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}

export function clockLabel(time: string): string {
  const clock = parseClock(time);
  if (clock === null) return time;
  const period = clock.hour >= 12 ? 'pm' : 'am';
  const hour12 = clock.hour % 12 === 0 ? 12 : clock.hour % 12;
  return `${hour12}:${String(clock.minute).padStart(2, '0')} ${period}`;
}

export function doseAlarmBody(medicine: Medicine, time: string): string {
  const dose =
    dosePresets.find((preset) => doseMatches(medicine.doseAmount, medicine.doseUnit, preset))
      ?.label ?? `${medicine.doseAmount} ${medicine.doseUnit}`;
  return `${dose} · ${foodLabel(medicine.food)} · ${clockLabel(time)}`;
}

export function weeklyAlarmId(medicineId: string, weekdayIndex: number, time: string): string {
  return `${doseAlarmIdPrefix}${medicineId}:w${weekdayIndex}:${time}`;
}

export function datedAlarmId(medicineId: string, date: string, time: string): string {
  return `${doseAlarmIdPrefix}${medicineId}:${date}:${time}`;
}

export function planMedicineAlarms(medicine: Medicine, now: Date): PlannedDoseAlarm[] {
  if (!medicine.reminders) return [];
  if (medicine.endsOn === null) return planWeeklyAlarms(medicine, now);
  return planDatedAlarms(medicine, medicine.endsOn, now);
}

export function planBoardFallbackAlarms(
  rows: BoardDoseRow[],
  date: string,
  now: Date,
): PlannedDoseAlarm[] {
  const alarms: PlannedDoseAlarm[] = [];
  for (const row of rows) {
    if (row.status !== 'pending') continue;
    const at = kolkataInstant(date, row.time);
    if (at === null || at.getTime() <= now.getTime()) continue;
    alarms.push({
      id: datedAlarmId(row.medicineId, date, row.time),
      title: row.name,
      body: `${row.detail} · ${clockLabel(row.time)}`,
      trigger: { kind: 'date', at },
      nextAt: at.getTime(),
    });
  }
  return alarms;
}

export function planDoseAlarms(medicines: Medicine[], now: Date): PlannedDoseAlarm[] {
  const alarms: PlannedDoseAlarm[] = [];
  for (const medicine of medicines) {
    alarms.push(...planMedicineAlarms(medicine, now));
  }
  return capDoseAlarms(alarms);
}

export function capDoseAlarms(alarms: PlannedDoseAlarm[]): PlannedDoseAlarm[] {
  return [...alarms]
    .sort((left, right) => left.nextAt - right.nextAt)
    .slice(0, maxPendingDoseAlarms);
}

function planWeeklyAlarms(medicine: Medicine, now: Date): PlannedDoseAlarm[] {
  const alarms: PlannedDoseAlarm[] = [];
  const bits = medicine.weekdays.padEnd(7, '0').slice(0, 7);
  for (let index = 0; index < 7; index += 1) {
    if (bits.charAt(index) !== '1') continue;
    for (const time of medicine.times) {
      const clock = parseClock(time);
      if (clock === null) continue;
      const weekday = expoWeekday(index);
      alarms.push({
        id: weeklyAlarmId(medicine.id, index, time),
        title: medicine.name,
        body: doseAlarmBody(medicine, time),
        trigger: {
          kind: 'weekly',
          weekday,
          hour: clock.hour,
          minute: clock.minute,
        },
        nextAt: nextWeeklyFire(weekday, clock.hour, clock.minute, now).getTime(),
      });
    }
  }
  return alarms;
}

function planDatedAlarms(medicine: Medicine, endsOn: string, now: Date): PlannedDoseAlarm[] {
  const alarms: PlannedDoseAlarm[] = [];
  const bits = medicine.weekdays.padEnd(7, '0').slice(0, 7);
  let date = medicine.startsOn;
  while (date <= endsOn) {
    const mondayIndex = mondayFirstWeekday(date);
    if (mondayIndex !== null && bits.charAt(mondayIndex) === '1') {
      for (const time of medicine.times) {
        const at = kolkataInstant(date, time);
        if (at === null || at.getTime() <= now.getTime()) continue;
        alarms.push({
          id: datedAlarmId(medicine.id, date, time),
          title: medicine.name,
          body: doseAlarmBody(medicine, time),
          trigger: { kind: 'date', at },
          nextAt: at.getTime(),
        });
      }
    }
    const next = addKolkataDays(date, 1);
    if (next === date) break;
    date = next;
  }
  return alarms;
}

function mondayFirstWeekday(date: string): number | null {
  const midnight = kolkataInstant(date, '00:00');
  if (midnight === null) return null;
  const sundayFirst = kolkataSundayFirst(midnight);
  if (sundayFirst < 0) return null;
  return (sundayFirst + 6) % 7;
}

function kolkataSundayFirst(instant: Date): number {
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(instant);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[label] ?? -1;
}

function nextWeeklyFire(weekday: number, hour: number, minute: number, now: Date): Date {
  const clock = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  let next: Date | null = null;
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    const parts = kolkataParts(candidate);
    if (parts.weekday !== weekday) continue;
    const at = kolkataInstant(`${parts.year}-${parts.month}-${parts.day}`, clock);
    if (at !== null && at.getTime() > now.getTime()) {
      next = at;
      break;
    }
  }
  return next ?? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
}

function kolkataParts(instant: Date): {
  year: string;
  month: string;
  day: string;
  weekday: number;
} {
  const date = kolkataDateString(instant);
  const [year, month, day] = date.split('-') as [string, string, string];
  return {
    year,
    month,
    day,
    weekday: expoWeekday((kolkataSundayFirst(instant) + 6) % 7),
  };
}
