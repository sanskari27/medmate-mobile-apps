import type { FamilyMember, Medicine, PrescriptionLine } from '../types/care';
import {
  applyDuration,
  changeLine,
  changeStartsOn,
  defaultMemberId,
  doseFromLabel,
  emptyMedicineDraft,
  emptyMemberDraft,
  foodChoice,
  lineDraft,
  medicineDraftFrom,
  medicineFieldErrors,
  medicineInput,
  memberDraftFrom,
  memberFieldErrors,
  memberInput,
  pairedLines,
  scheduleLines,
  selectedCount,
  selectedDuration,
  todayIso,
  toggleId,
  type LineDraft,
  type MedicineDraft,
  type MemberDraft,
} from './forms';

const medicine: Medicine = {
  id: 'med',
  memberId: 'self',
  productId: 'CARE1',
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

function member(overrides: Partial<FamilyMember> = {}): FamilyMember {
  return {
    id: 'm',
    displayName: 'Amma',
    relation: 'mother',
    ageYears: 62,
    birthday: null,
    conditions: ['diabetes'],
    allergies: [],
    mobile: null,
    consent: true,
    medicineCount: 1,
    dosesTakenToday: 0,
    dosesToday: 0,
    ...overrides,
  };
}

function draft(overrides: Partial<MedicineDraft> = {}): MedicineDraft {
  return {
    ...emptyMedicineDraft('self', '2026-11-30'),
    name: 'Telma',
    stockUnits: '4',
    ...overrides,
  };
}

function person(overrides: Partial<MemberDraft> = {}): MemberDraft {
  return {
    ...emptyMemberDraft(),
    displayName: 'Amma',
    ageYears: '62',
    consent: true,
    ...overrides,
  };
}

function line(overrides: Partial<LineDraft> = {}): LineDraft {
  return {
    lineId: 'line',
    selected: true,
    doseAmount: 1,
    doseUnit: 'tablet',
    food: 'after',
    weekdays: '1111111',
    days: '5',
    stockUnits: '5',
    times: ['08:00'],
    ...overrides,
  };
}

const prescriptionLine: PrescriptionLine = {
  id: 'line',
  productId: 'CARE1',
  name: 'Telma',
  doseLabel: '1 tablet',
  scheduled: false,
  rx: true,
};

describe('care forms', () => {
  it('builds a medicine only when the draft can be saved', () => {
    expect(todayIso(new Date(2026, 10, 30))).toBe('2026-11-30');
    expect(todayIso()).toEqual(expect.any(String));
    expect(medicineFieldErrors(draft({ name: '  ' }))).toEqual({
      name: 'Medicine name is required',
    });
    expect(medicineFieldErrors(draft({ memberId: '' }))).toEqual({
      memberId: 'Choose who this medicine is for',
    });
    expect(medicineFieldErrors(draft({ times: [] }))).toEqual({ times: 'Add a time' });
    expect(medicineFieldErrors(draft({ stockUnits: '1.5' }))).toEqual({
      stockUnits: 'Stock cannot be negative',
    });
    expect(medicineFieldErrors(draft({ stockUnits: '-1' }))).toEqual({
      stockUnits: 'Stock cannot be negative',
    });
    expect(medicineFieldErrors(draft({ startsOn: '' }))).toEqual({
      startsOn: 'Start date is required',
    });
    expect(medicineFieldErrors(draft({ startsOn: 'bad' }))).toEqual({
      startsOn: 'Start date is not valid',
    });
    expect(medicineFieldErrors(draft({ endsOn: 'bad' }))).toEqual({
      endsOn: 'End date is not valid',
    });
    expect(medicineFieldErrors(draft({ startsOn: '2026-12-04', endsOn: '2026-12-01' }))).toEqual({
      endsOn: 'Ends must be on or after Starts',
    });
    expect(
      medicineFieldErrors(
        draft({ name: '', memberId: '', times: [], stockUnits: '-1', startsOn: '' }),
      ),
    ).toEqual({
      memberId: 'Choose who this medicine is for',
      name: 'Medicine name is required',
      times: 'Add a time',
      stockUnits: 'Stock cannot be negative',
      startsOn: 'Start date is required',
    });
    expect(medicineInput(draft({ name: '  ' }))).toBeNull();
    expect(medicineInput(draft({ memberId: '' }))).toBeNull();
    expect(medicineInput(draft({ times: [] }))).toBeNull();
    expect(medicineInput(draft({ stockUnits: '1.5' }))).toBeNull();
    expect(medicineInput(draft({ stockUnits: '-1' }))).toBeNull();
    expect(medicineInput(draft({ startsOn: 'bad' }))).toBeNull();
    expect(medicineInput(draft({ endsOn: 'bad' }))).toBeNull();
    expect(medicineInput(draft({ startsOn: '2026-12-04', endsOn: '2026-12-01' }))).toBeNull();
    expect(medicineInput(draft({ note: '  ' }))?.note).toBeNull();
    expect(medicineInput(draft({ note: ' after food ' }))?.note).toBe('after food');
    expect(medicineDraftFrom(medicine).note).toBe('');
    expect(medicineDraftFrom({ ...medicine, note: 'evening' }).note).toBe('evening');
    const ongoing = applyDuration(draft(), null);
    expect(ongoing.endsOn).toBeNull();
    expect(selectedDuration('2026-11-30', null)).toBe('ongoing');
    expect(selectedDuration('2026-11-30', '2026-12-04')).toBe('5');
    expect(selectedDuration('2026-11-30', '2026-12-01')).toBe('');
    expect(changeStartsOn(applyDuration(draft(), 5), '2026-12-01').endsOn).toBe('2026-12-05');
    expect(changeStartsOn(draft({ endsOn: '2026-12-10' }), '2026-12-01').endsOn).toBe('2026-12-10');
    expect(changeStartsOn(applyDuration(draft(), null), '2026-12-01').endsOn).toBeNull();
    expect(foodChoice('Before food')).toBe('before');
    expect(foodChoice('After food')).toBe('after');
    expect(foodChoice('Any time')).toBe('any');
    expect(doseFromLabel('5 ml')).toEqual({ amount: 5, unit: 'ml' });
    expect(doseFromLabel('nope')).toEqual({ amount: 1, unit: 'tablet' });
  });

  it('builds a family member from age, birthday, or the account holder', () => {
    expect(memberFieldErrors(person({ displayName: ' ' }))).toEqual({
      displayName: 'Name is required',
    });
    expect(memberFieldErrors(person({ consent: false }))).toEqual({
      consent: 'Add this person only with their permission',
    });
    expect(memberFieldErrors(person({ displayName: '', ageYears: '', consent: false }))).toEqual({
      displayName: 'Name is required',
      ageYears: 'Age or birthday is required',
      consent: 'Add this person only with their permission',
    });
    expect(memberFieldErrors(emptyMemberDraft())).toEqual({
      displayName: 'Name is required',
      ageYears: 'Age or birthday is required',
      consent: 'Add this person only with their permission',
    });
    expect(memberInput(person({ displayName: ' ' }))).toBeNull();
    expect(memberInput(person({ consent: false }))).toBeNull();
    expect(memberInput(person({ relation: 'self', consent: false }))).toMatchObject({
      relation: 'self',
      consent: true,
      ageYears: null,
      mobile: null,
    });
    expect(memberInput(person({ mobile: '9845012345' }))).toMatchObject({ mobile: '9845012345' });
    expect(memberFieldErrors(person({ ageMode: 'birthday', birthday: '' }))).toEqual({
      birthday: 'Age or birthday is required',
    });
    expect(memberFieldErrors(person({ ageMode: 'birthday', birthday: 'bad' }))).toEqual({
      birthday: 'Birthday is not valid',
    });
    expect(memberInput(person({ ageMode: 'birthday', birthday: '' }))).toBeNull();
    expect(memberInput(person({ ageMode: 'birthday', birthday: 'bad' }))).toBeNull();
    expect(memberInput(person({ ageMode: 'birthday', birthday: '1964-01-02' }))).toMatchObject({
      birthday: '1964-01-02',
    });
    expect(memberFieldErrors(person({ ageYears: '1.5' }))).toEqual({
      ageYears: 'Age must be between 0 and 120',
    });
    expect(memberInput(person({ ageYears: '1.5' }))).toBeNull();
    expect(memberInput(person({ ageYears: '-1' }))).toBeNull();
    expect(memberInput(person({ ageYears: '121' }))).toBeNull();
    expect(memberInput(person())).toMatchObject({ ageYears: 62 });
    expect(memberDraftFrom(member()).ageMode).toBe('age');
    expect(memberDraftFrom(member({ ageYears: null })).ageYears).toBe('');
    expect(memberDraftFrom(member({ birthday: '1964-01-02' })).ageMode).toBe('birthday');
    expect(memberDraftFrom(member({ birthday: '1964-01-02', ageYears: 62 })).ageYears).toBe('');
    expect(memberDraftFrom(member({ mobile: '+919845012345' })).mobile).toBe('+919845012345');
    expect(defaultMemberId([])).toBeNull();
    expect(defaultMemberId([{ id: 'a', relation: 'mother' }])).toBe('a');
    expect(
      defaultMemberId([
        { id: 'a', relation: 'mother' },
        { id: 's', relation: 'self' },
      ]),
    ).toBe('s');
    expect(toggleId(['diabetes'], 'diabetes')).toEqual([]);
    expect(toggleId([], 'diabetes')).toEqual(['diabetes']);
  });

  it('keeps only complete prescription lines', () => {
    expect(lineDraft(prescriptionLine).selected).toBe(true);
    expect(lineDraft({ ...prescriptionLine, scheduled: true }).selected).toBe(false);
    expect(scheduleLines([line({ selected: false })])).toBeNull();
    expect(scheduleLines([line({ days: '1.5' })])).toBeNull();
    expect(scheduleLines([line({ days: '0' })])).toBeNull();
    expect(scheduleLines([line({ days: '366' })])).toBeNull();
    expect(scheduleLines([line({ stockUnits: '1.5' })])).toBeNull();
    expect(scheduleLines([line({ stockUnits: '-1' })])).toBeNull();
    expect(scheduleLines([line({ times: [] })])).toBeNull();
    expect(scheduleLines([line({ selected: false }), line({ days: '365' })])).toEqual([
      expect.objectContaining({ days: 365, stockUnits: 5 }),
    ]);
    expect(changeLine(null, 'line', (item) => item)).toBeNull();
    const changed = changeLine([line(), line({ lineId: 'other' })], 'line', (item) => ({
      ...item,
      days: '7',
    }));
    expect(changed?.[0]?.days).toBe('7');
    expect(changed?.[1]?.lineId).toBe('other');
    expect(pairedLines([prescriptionLine], [line(), line({ lineId: 'missing' })])).toEqual([
      { line: prescriptionLine, draft: expect.objectContaining({ lineId: 'line' }) },
    ]);
    expect(selectedCount(null)).toBe(0);
    expect(selectedCount([line({ selected: false })])).toBe(0);
    expect(selectedCount([line()])).toBe(1);
  });
});
