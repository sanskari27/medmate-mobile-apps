import { createAsyncThunk } from '@reduxjs/toolkit';

import type { PlannedDoseAlarm as ServiceDoseAlarm } from '../../../services/notifications';
import type { AppExtra } from '../../auth/store/auth.slice';
import type { DosageBoard, Medicine } from '../types/care';
import {
  addKolkataDays,
  capDoseAlarms,
  planBoardFallbackAlarms,
  planDoseAlarms,
  type PlannedDoseAlarm,
} from '../utils/dose-reminders';

type ThunkConfig = {
  state: { auth: { session: { accessToken: string } | null } };
  extra: AppExtra;
  rejectValue: string;
};

const discoveryDays = 7;

export const syncDoseReminders = createAsyncThunk<void, void, ThunkConfig>(
  'care/syncDoseReminders',
  async (_argument, api) => {
    const token = api.getState().auth.session?.accessToken ?? null;
    if (!token) {
      await api.extra.doseAlarms.cancelAll();
      return;
    }

    const ready = await api.extra.doseAlarms.ensureReady();
    if (ready !== 'ready') {
      if (ready === 'denied') await api.extra.doseAlarms.cancelAll();
      return;
    }

    try {
      const todayBoard = await api.extra.careApi.dosage(token, null, null);
      const dates = discoveryDates(todayBoard.today);
      const boards = await loadBoards(api.extra, token, dates, todayBoard);
      const medicineIds = medicineIdsFromBoards(boards);
      const { medicines, missing } = await loadMedicines(api.extra, token, medicineIds);
      const now = new Date();
      const alarms = capDoseAlarms([
        ...planDoseAlarms(medicines, now),
        ...fallbackAlarms(boards, missing, now),
      ]);
      await api.extra.doseAlarms.replace(stripNextAt(alarms));
    } catch {
      // Leave the previous alarm set when discovery fails.
    }
  },
);

export const clearDoseReminders = createAsyncThunk<void, void, ThunkConfig>(
  'care/clearDoseReminders',
  async (_argument, api) => {
    await api.extra.doseAlarms.cancelAll();
  },
);

function discoveryDates(today: string): string[] {
  return Array.from({ length: discoveryDays }, (_, index) => addKolkataDays(today, index));
}

async function loadBoards(
  extra: AppExtra,
  token: string,
  dates: string[],
  todayBoard: DosageBoard,
): Promise<DosageBoard[]> {
  const boards: DosageBoard[] = [todayBoard];
  for (const date of dates.slice(1)) {
    try {
      boards.push(await extra.careApi.dosage(token, null, date));
    } catch {
      // Skip a day the board cannot load.
    }
  }
  return boards;
}

function medicineIdsFromBoards(boards: DosageBoard[]): string[] {
  const ids = new Set<string>();
  for (const board of boards) {
    for (const medicine of board.medicines) ids.add(medicine.id);
    for (const group of board.groups) {
      for (const dose of group.doses) ids.add(dose.medicineId);
    }
  }
  return [...ids];
}

async function loadMedicines(
  extra: AppExtra,
  token: string,
  ids: string[],
): Promise<{ medicines: Medicine[]; missing: Set<string> }> {
  const medicines: Medicine[] = [];
  const missing = new Set<string>();
  for (const id of ids) {
    try {
      medicines.push(await extra.careApi.medicine(token, id));
    } catch {
      missing.add(id);
    }
  }
  return { medicines, missing };
}

function fallbackAlarms(
  boards: DosageBoard[],
  missing: Set<string>,
  now: Date,
): PlannedDoseAlarm[] {
  if (missing.size === 0) return [];
  const alarms: PlannedDoseAlarm[] = [];
  for (const board of boards) {
    const rows = board.groups
      .flatMap((group) => group.doses)
      .filter((dose) => missing.has(dose.medicineId));
    alarms.push(...planBoardFallbackAlarms(rows, board.date, now));
  }
  return alarms;
}

function stripNextAt(alarms: PlannedDoseAlarm[]): ServiceDoseAlarm[] {
  return alarms.map(({ id, title, body, trigger }) => ({ id, title, body, trigger }));
}
