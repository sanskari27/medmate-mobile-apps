import type { Medicine } from '../types/care';
import {
  addKolkataDays,
  capDoseAlarms,
  clockLabel,
  doseAlarmBody,
  expoWeekday,
  kolkataInstant,
  maxPendingDoseAlarms,
  parseClock,
  planBoardFallbackAlarms,
  planDoseAlarms,
  planMedicineAlarms,
  weeklyAlarmId,
} from './dose-reminders';

const base: Medicine = {
  id: 'med',
  memberId: 'self',
  productId: null,
  name: 'Telma',
  doseAmount: 1,
  doseUnit: 'tablet',
  food: 'after',
  weekdays: '1000000',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 10,
  unitsPerDose: 1,
  reminders: true,
  note: null,
  times: ['08:00'],
  supplyDays: 10,
};

describe('dose reminder planning', () => {
  it('maps weekdays, clocks, and Kolkata instants', () => {
    expect(expoWeekday(0)).toBe(2);
    expect(expoWeekday(6)).toBe(1);
    expect(expoWeekday(-1)).toBe(1);
    expect(parseClock('08:00')).toEqual({ hour: 8, minute: 0 });
    expect(parseClock('24:00')).toBeNull();
    expect(parseClock('08:60')).toBeNull();
    expect(parseClock('bad')).toBeNull();
    expect(clockLabel('08:00')).toBe('8:00 am');
    expect(clockLabel('00:05')).toBe('12:05 am');
    expect(clockLabel('12:00')).toBe('12:00 pm');
    expect(clockLabel('bad')).toBe('bad');
    expect(kolkataInstant('2026-11-30', '08:00')?.toISOString()).toBe('2026-11-30T02:30:00.000Z');
    expect(kolkataInstant('bad', '08:00')).toBeNull();
    expect(kolkataInstant('2026-11-30', 'bad')).toBeNull();
    expect(addKolkataDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addKolkataDays('bad', 1)).toBe('bad');
    expect(doseAlarmBody(base, '08:00')).toBe('1 tablet · After food · 8:00 am');
    expect(doseAlarmBody({ ...base, doseAmount: 3, doseUnit: 'tablet' }, '08:00')).toBe(
      '3 tablet · After food · 8:00 am',
    );
    expect(weeklyAlarmId('med', 0, '08:00')).toBe('medmate-dose:med:w0:08:00');

    const format = jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(((
      _locale?: string | string[],
      options?: Intl.DateTimeFormatOptions,
    ) => {
      if (options?.weekday !== undefined) {
        return {
          format: () => 'Nope',
          formatToParts: () => [],
          resolvedOptions: () => ({}) as Intl.ResolvedDateTimeFormatOptions,
        };
      }
      return {
        formatToParts: () => [],
        format: () => '',
        resolvedOptions: () => ({}) as Intl.ResolvedDateTimeFormatOptions,
      };
    }) as unknown as typeof Intl.DateTimeFormat);
    expect(addKolkataDays('2026-11-30', 0).length).toBeGreaterThan(0);
    const now = new Date('2026-11-30T03:00:00.000Z');
    expect(planMedicineAlarms(base, now)).toHaveLength(1);
    format.mockRestore();
  });

  it('builds repeating weekly alarms when there is no end date', () => {
    const now = new Date('2026-11-30T03:00:00.000Z');
    const alarms = planMedicineAlarms(base, now);
    expect(alarms).toHaveLength(1);
    expect(alarms[0]?.trigger).toEqual({ kind: 'weekly', weekday: 2, hour: 8, minute: 0 });
    expect(planMedicineAlarms({ ...base, reminders: false }, now)).toEqual([]);
    expect(planMedicineAlarms({ ...base, times: ['bad'] }, now)).toEqual([]);
    expect(planMedicineAlarms({ ...base, weekdays: '0000000' }, now)).toEqual([]);
  });

  it('builds one-shot alarms through the end date and skips past times', () => {
    const now = new Date('2026-11-30T03:00:00.000Z');
    const course = {
      ...base,
      weekdays: '1111111',
      startsOn: '2026-11-30',
      endsOn: '2026-12-01',
      times: ['08:00', '20:00'],
      food: 'before' as const,
    };
    const alarms = planMedicineAlarms(course, now);
    expect(alarms.every((alarm) => alarm.trigger.kind === 'date')).toBe(true);
    expect(alarms.every((alarm) => alarm.nextAt > now.getTime())).toBe(true);
    expect(alarms.length).toBeGreaterThan(0);
    expect(alarms[0]?.body).toContain('Before food');
    expect(planMedicineAlarms({ ...course, endsOn: '2026-11-29' }, now)).toEqual([]);
    expect(
      planMedicineAlarms({ ...course, startsOn: '2026-11-3', endsOn: '2026-12-01' }, now),
    ).toEqual([]);
    expect(
      planMedicineAlarms({ ...course, food: 'any', doseAmount: 5, doseUnit: 'ml' }, now)[0]?.body,
    ).toContain('Any time');

    const Actual = Intl.DateTimeFormat;
    const weekday = jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(((
      locale?: string | string[],
      options?: Intl.DateTimeFormatOptions,
    ) => {
      const base = new Actual(locale, options);
      if (options?.weekday !== undefined && options.year === undefined) {
        return {
          format: () => 'Nope',
          formatToParts: (value?: Date | number) => base.formatToParts(value),
          resolvedOptions: () => base.resolvedOptions(),
        };
      }
      return base;
    }) as unknown as typeof Intl.DateTimeFormat);
    expect(planMedicineAlarms(course, now)).toEqual([]);
    weekday.mockRestore();
  });

  it('keeps board fallbacks for pending future doses only', () => {
    const now = new Date('2026-11-30T03:00:00.000Z');
    const alarms = planBoardFallbackAlarms(
      [
        {
          id: 'd1',
          medicineId: 'med',
          name: 'Telma',
          detail: '1 tablet',
          time: '20:00',
          status: 'pending',
        },
        {
          id: 'd2',
          medicineId: 'med',
          name: 'Telma',
          detail: '1 tablet',
          time: '08:00',
          status: 'pending',
        },
        {
          id: 'd3',
          medicineId: 'med',
          name: 'Telma',
          detail: '1 tablet',
          time: '21:00',
          status: 'taken',
        },
      ],
      '2026-11-30',
      now,
    );
    expect(alarms).toHaveLength(1);
    expect(alarms[0]?.body).toBe('1 tablet · 8:00 pm');
    expect(
      planBoardFallbackAlarms(
        [
          {
            id: 'd4',
            medicineId: 'med',
            name: 'Telma',
            detail: '1 tablet',
            time: 'bad',
            status: 'pending',
          },
        ],
        '2026-11-30',
        now,
      ),
    ).toEqual([]);
  });

  it('caps the soonest alarms at the platform limit', () => {
    const now = new Date('2026-11-30T03:00:00.000Z');
    const longCourse = {
      ...base,
      weekdays: '1111111',
      startsOn: '2026-11-30',
      endsOn: '2027-03-01',
      times: ['08:00', '13:00', '18:00', '20:00'],
    };
    const alarms = planDoseAlarms([longCourse], now);
    expect(alarms.length).toBe(maxPendingDoseAlarms);
    expect(capDoseAlarms(alarms).length).toBe(maxPendingDoseAlarms);
    for (let index = 1; index < alarms.length; index += 1) {
      expect(alarms[index]!.nextAt).toBeGreaterThanOrEqual(alarms[index - 1]!.nextAt);
    }
  });
});
