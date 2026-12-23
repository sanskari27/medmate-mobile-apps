import type {
  FamilyMember,
  FoodTiming,
  Medicine,
  MedicineInput,
  MemberInput,
  PrescriptionLine,
  ScheduleLineInput,
} from '../types/care';
import { endsBeforeStart, parseIso } from './birthday';
import { dosePresets, durationChoices, endDate, foodLabel } from './care';
import {
  ageInvalid,
  ageOrBirthdayRequired,
  birthdayInvalid,
  consentRequired,
  endInvalid,
  endsBeforeStarts,
  medicineNameRequired,
  nameRequired,
  startInvalid,
  startRequired,
  stockInvalid,
  timeRequired,
  whoRequired,
} from './copy';

export type MedicineDraft = {
  memberId: string;
  productId: string | null;
  name: string;
  doseAmount: number;
  doseUnit: MedicineInput['doseUnit'];
  food: FoodTiming;
  weekdays: string;
  startsOn: string;
  endsOn: string | null;
  stockUnits: string;
  reminders: boolean;
  note: string;
  times: string[];
};

export type MemberDraft = {
  displayName: string;
  relation: MemberInput['relation'];
  ageMode: 'age' | 'birthday';
  ageYears: string;
  birthday: string;
  conditions: string[];
  allergies: string[];
  mobile: string;
  consent: boolean;
};

export type LineDraft = {
  lineId: string;
  selected: boolean;
  doseAmount: number;
  doseUnit: ScheduleLineInput['doseUnit'];
  food: FoodTiming;
  weekdays: string;
  days: string;
  stockUnits: string;
  times: string[];
};

export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function emptyMedicineDraft(memberId: string, startsOn: string): MedicineDraft {
  return {
    memberId,
    productId: null,
    name: '',
    doseAmount: 1,
    doseUnit: 'tablet',
    food: 'after',
    weekdays: '1111111',
    startsOn,
    endsOn: null,
    stockUnits: '0',
    reminders: true,
    note: '',
    times: ['08:00'],
  };
}

export function medicineDraftFrom(medicine: Medicine): MedicineDraft {
  return {
    memberId: medicine.memberId,
    productId: medicine.productId,
    name: medicine.name,
    doseAmount: medicine.doseAmount,
    doseUnit: medicine.doseUnit,
    food: medicine.food,
    weekdays: medicine.weekdays,
    startsOn: medicine.startsOn,
    endsOn: medicine.endsOn,
    stockUnits: String(medicine.stockUnits),
    reminders: medicine.reminders,
    note: medicine.note ?? '',
    times: medicine.times,
  };
}

export type MedicineField = 'memberId' | 'name' | 'times' | 'stockUnits' | 'startsOn' | 'endsOn';

export function medicineFieldErrors(draft: MedicineDraft): Partial<Record<MedicineField, string>> {
  const errors: Partial<Record<MedicineField, string>> = {};
  if (draft.memberId.length === 0) errors.memberId = whoRequired;
  if (draft.name.trim().length === 0) errors.name = medicineNameRequired;
  if (draft.times.length === 0) errors.times = timeRequired;
  const stock = Number(draft.stockUnits);
  if (!Number.isInteger(stock) || stock < 0) errors.stockUnits = stockInvalid;
  if (draft.startsOn.trim().length === 0) errors.startsOn = startRequired;
  else if (!parseIso(draft.startsOn)) errors.startsOn = startInvalid;
  if (draft.endsOn !== null) {
    if (!parseIso(draft.endsOn)) errors.endsOn = endInvalid;
    else if (endsBeforeStart(draft.startsOn, draft.endsOn)) errors.endsOn = endsBeforeStarts;
  }
  return errors;
}

export function medicineInput(draft: MedicineDraft): MedicineInput | null {
  if (Object.keys(medicineFieldErrors(draft)).length > 0) return null;
  const name = draft.name.trim();
  const stock = Number(draft.stockUnits);
  const note = draft.note.trim();
  return {
    memberId: draft.memberId,
    productId: draft.productId,
    name,
    doseAmount: draft.doseAmount,
    doseUnit: draft.doseUnit,
    food: draft.food,
    weekdays: draft.weekdays,
    startsOn: draft.startsOn,
    endsOn: draft.endsOn,
    stockUnits: stock,
    reminders: draft.reminders,
    note: note.length === 0 ? null : note,
    times: draft.times,
  };
}

export function applyDuration(draft: MedicineDraft, days: number | null): MedicineDraft {
  return { ...draft, endsOn: endDate(draft.startsOn, days) };
}

export function changeStartsOn(draft: MedicineDraft, startsOn: string): MedicineDraft {
  const next = { ...draft, startsOn };
  for (const choice of durationChoices) {
    if (endDate(draft.startsOn, choice.days) === draft.endsOn) {
      return applyDuration(next, choice.days);
    }
  }
  return next;
}

export function selectedDuration(startsOn: string, endsOn: string | null): string {
  const match = durationChoices.find((choice) => endDate(startsOn, choice.days) === endsOn);
  if (!match) return '';
  return match.id;
}

export function foodChoice(label: string): FoodTiming {
  if (label === 'Before food') return 'before';
  if (label === 'After food') return 'after';
  return 'any';
}

export function foodChoiceLabel(food: FoodTiming): string {
  return foodLabel(food);
}

export function emptyMemberDraft(): MemberDraft {
  return {
    displayName: '',
    relation: 'mother',
    ageMode: 'age',
    ageYears: '',
    birthday: '',
    conditions: [],
    allergies: [],
    mobile: '',
    consent: false,
  };
}

export function memberDraftFrom(member: FamilyMember): MemberDraft {
  const birthday = member.birthday;
  const ageYears = member.ageYears;
  return {
    displayName: member.displayName,
    relation: member.relation,
    ageMode: birthday === null ? 'age' : 'birthday',
    ageYears: ageYears === null || birthday !== null ? '' : String(ageYears),
    birthday: birthday ?? '',
    conditions: member.conditions,
    allergies: member.allergies,
    mobile: member.mobile ?? '',
    consent: member.consent,
  };
}

export type MemberField = 'displayName' | 'ageYears' | 'birthday' | 'consent';

export function memberFieldErrors(draft: MemberDraft): Partial<Record<MemberField, string>> {
  const errors: Partial<Record<MemberField, string>> = {};
  if (draft.displayName.trim().length === 0) errors.displayName = nameRequired;
  if (draft.relation === 'self') return errors;
  if (draft.ageMode === 'birthday') {
    if (draft.birthday.length === 0) errors.birthday = ageOrBirthdayRequired;
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.birthday)) errors.birthday = birthdayInvalid;
  } else if (draft.ageYears.trim().length === 0) {
    errors.ageYears = ageOrBirthdayRequired;
  } else {
    const age = Number(draft.ageYears);
    if (!Number.isInteger(age) || age < 0 || age > 120) errors.ageYears = ageInvalid;
  }
  if (!draft.consent) errors.consent = consentRequired;
  return errors;
}

export function memberInput(draft: MemberDraft): MemberInput | null {
  if (Object.keys(memberFieldErrors(draft)).length > 0) return null;
  const displayName = draft.displayName.trim();
  const mobile = draft.mobile.trim();
  const shared = {
    displayName,
    relation: draft.relation,
    conditions: draft.conditions,
    allergies: draft.allergies,
    mobile: mobile.length === 0 ? null : mobile,
    consent: draft.relation === 'self' ? true : draft.consent,
  };
  if (draft.relation === 'self') {
    return { ...shared, ageYears: null, birthday: null };
  }
  if (draft.ageMode === 'birthday') {
    return { ...shared, ageYears: null, birthday: draft.birthday };
  }
  return { ...shared, ageYears: Number(draft.ageYears), birthday: null };
}

export function changeLine(
  current: LineDraft[] | null,
  lineId: string,
  change: (line: LineDraft) => LineDraft,
): LineDraft[] | null {
  if (current === null) return null;
  return current.map((line) => (line.lineId === lineId ? change(line) : line));
}

export function pairedLines(
  lines: PrescriptionLine[],
  drafts: LineDraft[],
): { line: PrescriptionLine; draft: LineDraft }[] {
  return drafts.flatMap((draft) => {
    const line = lines.find((item) => item.id === draft.lineId);
    if (!line) return [];
    return [{ line, draft }];
  });
}

export function selectedCount(drafts: LineDraft[] | null): number {
  if (drafts === null) return 0;
  return drafts.filter((line) => line.selected).length;
}

export function lineDraft(line: PrescriptionLine): LineDraft {
  return {
    lineId: line.id,
    selected: !line.scheduled,
    doseAmount: 1,
    doseUnit: 'tablet',
    food: 'after',
    weekdays: '1111111',
    days: '5',
    stockUnits: '5',
    times: ['08:00'],
  };
}

export function scheduleLines(drafts: LineDraft[]): ScheduleLineInput[] | null {
  const selected = drafts.filter((line) => line.selected);
  if (selected.length === 0) return null;
  const lines: ScheduleLineInput[] = [];
  for (const line of selected) {
    const days = Number(line.days);
    const stock = Number(line.stockUnits);
    if (!Number.isInteger(days) || days < 1 || days > 365) return null;
    if (!Number.isInteger(stock) || stock < 0) return null;
    if (line.times.length === 0) return null;
    lines.push({
      lineId: line.lineId,
      doseAmount: line.doseAmount,
      doseUnit: line.doseUnit,
      food: line.food,
      weekdays: line.weekdays,
      days,
      stockUnits: stock,
      times: line.times,
    });
  }
  return lines;
}

export function defaultMemberId(members: { id: string; relation: string }[]): string | null {
  const self = members.find((member) => member.relation === 'self');
  if (self) return self.id;
  const first = members[0];
  if (!first) return null;
  return first.id;
}

export function toggleId(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((item) => item !== id);
  return [...ids, id];
}

export function doseFromLabel(label: string): { amount: number; unit: MedicineInput['doseUnit'] } {
  const match = dosePresets.find((preset) => preset.label === label);
  if (!match) return { amount: 1, unit: 'tablet' };
  return { amount: match.amount, unit: match.unit };
}

export const foodOptions = ['Before food', 'After food', 'Any time'];
export const ageOptions = ['Age', 'Birthday'];
