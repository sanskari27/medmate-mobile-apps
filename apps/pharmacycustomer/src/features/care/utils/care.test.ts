import type { FamilyMember } from '../types/care';
import {
  avatarInitials,
  chipInitial,
  choiceLabel,
  conditionChoices,
  confirmLabel,
  consentCopy,
  dayHeading,
  doseMatches,
  endDate,
  foodLabel,
  groupTaken,
  issuedLabel,
  medicineCountLine,
  memberLine,
  nextDose,
  progressSentence,
  relationLabel,
  slotIcon,
  slotTitle,
  summarySentence,
  supplyDays,
  supplySentence,
  toggleTime,
  toggleWeekday,
  unitsPerDoseLabel,
  weekCount,
} from './care';

const selfMember: FamilyMember = {
  id: 'self',
  displayName: 'Priya Sharma',
  relation: 'self',
  ageYears: 34,
  birthday: null,
  conditions: [],
  allergies: [],
  mobile: null,
  consent: true,
  medicineCount: 3,
  dosesTakenToday: 3,
  dosesToday: 5,
};

describe('care display', () => {
  it('formats people, doses, stock, and schedule copy', () => {
    expect(chipInitial('')).toBe('?');
    expect(chipInitial('priya')).toBe('P');
    expect(avatarInitials('')).toBe('?');
    expect(avatarInitials('Priya')).toBe('P');
    expect(avatarInitials('Priya Sharma')).toBe('PS');
    expect(relationLabel('mother')).toBe('Mother');
    expect(relationLabel('cousin')).toBe('cousin');
    expect(slotIcon('morning')).toBe('bolt');
    expect(slotIcon('afternoon')).toBe('clock');
    expect(slotIcon('evening')).toBe('star');
    expect(slotIcon('night')).toBe('bell');
    expect(slotTitle('morning')).toBe('Morning');
    expect(slotTitle('afternoon')).toBe('Afternoon');
    expect(slotTitle('evening')).toBe('Evening');
    expect(slotTitle('night')).toBe('Night');
    expect(groupTaken(2, 2)).toBe('2 of 2 taken');
    expect(progressSentence(3, 5)).toBe('3 of 5 doses taken');
    expect(nextDose(null)).toBeNull();
    expect(nextDose('')).toBeNull();
    expect(nextDose('Calcium · 8:00 pm')).toBe('Next: Calcium · 8:00 pm');
    expect(
      weekCount([
        { complete: true, today: false, total: 2 },
        { complete: false, today: false, total: 0 },
        { complete: false, today: true, total: 2 },
      ]),
    ).toBe('1 of 1 days complete');
    expect(weekCount([{ complete: false, today: false, total: 0 }])).toBeNull();
    expect(dayHeading({ weekday: 'Fri', today: true })).toBe('Today');
    expect(dayHeading({ weekday: 'Fri', today: false })).toBe('Fri');
    expect(choiceLabel('diabetes', conditionChoices)).toBe('Diabetes');
    expect(choiceLabel('unknown', conditionChoices)).toBe('unknown');
    expect(memberLine(selfMember)).toBe('34 yrs · 3 medicines · 3/5 doses today');
    expect(memberLine({ ...selfMember, ageYears: null, medicineCount: 1 })).toBe(
      '1 medicine · 3/5 doses today',
    );
    expect(memberLine({ ...selfMember, relation: 'mother', ageYears: 62 })).toBe('Mother · 62 yrs');
    expect(memberLine({ ...selfMember, relation: 'mother', ageYears: null })).toBe('Mother');
    expect(medicineCountLine(0)).toBe('No medicines yet');
    expect(medicineCountLine(1)).toBe('1 medicine');
    expect(medicineCountLine(2)).toBe('2 medicines');
    expect(consentCopy('other')).toBe('They know I am adding their health details');
    expect(consentCopy('mother')).toBe('My mother knows I am adding their health details');
    expect(supplyDays(4, 0, '1111111', 1)).toBe(0);
    expect(supplyDays(4, 1, '1111111', 0)).toBe(0);
    expect(supplyDays(4, 1, '0000000', 1)).toBe(0);
    expect(supplyDays(4, 1, '1111111', 1)).toBe(4);
    expect(supplyDays(28, 1, '1111111', 2)).toBe(14);
    expect(supplyDays(12, 1, '1010100', 1)).toBe(28);
    expect(supplySentence(1)).toBe('Lasts about 1 day');
    expect(supplySentence(4)).toBe('Lasts about 4 days');
    expect(endDate('2026-11-30', null)).toBeNull();
    expect(endDate('2026-11-30', 5)).toBe('2026-12-04');
    expect(toggleWeekday('1000000', 0)).toBe('1000000');
    expect(toggleWeekday('0100000', 0)).toBe('1100000');
    expect(toggleWeekday('1100000', 0)).toBe('0100000');
    expect(toggleWeekday('1111111', 9)).toBe('1111111');
    expect(toggleTime(['08:00'], '08:00')).toEqual([]);
    expect(toggleTime(['08:00'], '13:00')).toEqual(['08:00', '13:00']);
    expect(toggleTime(['01:00', '02:00', '03:00', '04:00', '05:00', '06:00'], '07:00')).toEqual([
      '01:00',
      '02:00',
      '03:00',
      '04:00',
      '05:00',
      '06:00',
    ]);
    expect(doseMatches(1, 'tablet', { amount: 1, unit: 'tablet' })).toBe(true);
    expect(doseMatches(2, 'tablet', { amount: 1, unit: 'tablet' })).toBe(false);
    expect(foodLabel('before')).toBe('Before food');
    expect(foodLabel('after')).toBe('After food');
    expect(foodLabel('any')).toBe('Any time');
    expect(summarySentence('Telma', 1, 'tablet', ['08:00', '07:15'], 'after')).toBe(
      'Telma: 1 tablet · Morning 8:00 am, 07:15 · After food',
    );
    expect(summarySentence('Iron', 3, 'tablet', ['08:00'], 'before')).toBe(
      'Iron: 3 tablet · Morning 8:00 am · Before food',
    );
    expect(issuedLabel('MedMate doctor', '2026-11-30')).toBe('From MedMate doctor, 30 Nov');
    expect(confirmLabel(1)).toBe('Confirm 1 medicine and start reminders');
    expect(confirmLabel(2)).toBe('Confirm 2 medicines and start reminders');
    expect(unitsPerDoseLabel(0.5)).toBe('0.5');
  });
});
