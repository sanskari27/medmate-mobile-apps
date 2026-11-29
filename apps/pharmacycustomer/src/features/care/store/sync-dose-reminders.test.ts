import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import {
  idleAuthApi,
  idleCareApi,
  idleDoseAlarms,
  signedInState,
  signedOutState,
  testExtra,
} from '../../../../test/render';
import type { DosageBoard, Medicine } from '../types/care';
import { clearDoseReminders, syncDoseReminders } from './sync-dose-reminders';

const medicine: Medicine = {
  id: 'med',
  memberId: 'self',
  productId: null,
  name: 'Telma',
  doseAmount: 1,
  doseUnit: 'tablet',
  food: 'after',
  weekdays: '1111111',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 4,
  unitsPerDose: 1,
  reminders: true,
  note: null,
  times: ['08:00'],
  supplyDays: 4,
};

const board: DosageBoard = {
  date: '2026-11-30',
  today: '2026-11-30',
  memberId: null,
  people: [],
  progress: { taken: 0, total: 1, percent: 0, next: null },
  week: [],
  lowStock: null,
  groups: [
    {
      slot: 'morning',
      taken: 0,
      total: 1,
      doses: [
        {
          id: 'd',
          medicineId: 'med',
          name: 'Telma',
          detail: '1 tablet',
          time: '08:00',
          timeLabel: '8:00 am',
          status: 'pending',
          due: false,
        },
      ],
    },
  ],
  medicines: [{ id: 'med', name: 'Telma', summary: 'daily', stockLine: '4 left', productId: null }],
  prescriptionId: null,
};

describe('syncDoseReminders', () => {
  it('schedules repeating alarms for medicines with reminders on', async () => {
    const doseAlarms = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const careApi = idleCareApi({
      dosage: jest.fn(async (_token, _member, date) => {
        if (date === '2026-12-01') throw new Error('skip day');
        return date === null || date === '2026-11-30'
          ? board
          : { ...board, date: date ?? board.date };
      }),
      medicine: jest.fn(async () => medicine),
    });
    const store = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        careApi,
        undefined,
        doseAlarms,
      ),
      signedInState(),
    );

    await store.dispatch(syncDoseReminders());
    expect(doseAlarms.ensureReady).toHaveBeenCalled();
    expect(doseAlarms.replace).toHaveBeenCalled();
    const alarms = jest.mocked(doseAlarms.replace).mock.calls[0]?.[0] ?? [];
    expect(alarms.length).toBeGreaterThan(0);
    expect(alarms.every((alarm) => alarm.trigger.kind === 'weekly')).toBe(true);
  });

  it('cancels when signed out, denied, or reminders are off, and falls back when a medicine read fails', async () => {
    const doseAlarms = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const signedOut = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        idleCareApi(),
        undefined,
        doseAlarms,
      ),
      signedOutState(),
    );
    await signedOut.dispatch(syncDoseReminders());
    expect(doseAlarms.cancelAll).toHaveBeenCalled();

    const denied = idleDoseAlarms({ ensureReady: jest.fn(async () => 'denied' as const) });
    const deniedStore = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        idleCareApi(),
        undefined,
        denied,
      ),
      signedInState(),
    );
    await deniedStore.dispatch(syncDoseReminders());
    expect(denied.cancelAll).toHaveBeenCalled();
    expect(denied.replace).not.toHaveBeenCalled();

    const unavailable = idleDoseAlarms({
      ensureReady: jest.fn(async () => 'unavailable' as const),
    });
    const unavailableStore = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        idleCareApi(),
        undefined,
        unavailable,
      ),
      signedInState(),
    );
    await unavailableStore.dispatch(syncDoseReminders());
    expect(unavailable.cancelAll).not.toHaveBeenCalled();
    expect(unavailable.replace).not.toHaveBeenCalled();

    const off = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const offApi = idleCareApi({
      dosage: jest.fn(async () => board),
      medicine: jest.fn(async () => ({ ...medicine, reminders: false })),
    });
    const offStore = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        offApi,
        undefined,
        off,
      ),
      signedInState(),
    );
    await offStore.dispatch(syncDoseReminders());
    expect(off.replace).toHaveBeenCalledWith([]);

    const fallback = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const fallbackApi = idleCareApi({
      dosage: jest.fn(async () => ({
        ...board,
        date: '2026-12-01',
        today: '2026-11-30',
        groups: [
          {
            slot: 'night' as const,
            taken: 0,
            total: 1,
            doses: [
              {
                id: 'd2',
                medicineId: 'med',
                name: 'Telma',
                detail: '1 tablet',
                time: '20:00',
                timeLabel: '8:00 pm',
                status: 'pending' as const,
                due: false,
              },
            ],
          },
        ],
      })),
      medicine: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const fallbackStore = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        fallbackApi,
        undefined,
        fallback,
      ),
      signedInState(),
    );
    await fallbackStore.dispatch(syncDoseReminders());
    expect(fallback.replace).toHaveBeenCalled();

    await fallbackStore.dispatch(clearDoseReminders());
    expect(fallback.cancelAll).toHaveBeenCalled();

    const failed = idleDoseAlarms({ ensureReady: jest.fn(async () => 'ready' as const) });
    const failedApi = idleCareApi({
      dosage: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const failedStore = createAppStore(
      testExtra(
        idleAuthApi(),
        createMemorySessionStore(),
        undefined,
        undefined,
        failedApi,
        undefined,
        failed,
      ),
      signedInState(),
    );
    await failedStore.dispatch(syncDoseReminders());
    expect(failed.replace).not.toHaveBeenCalled();
  });
});
