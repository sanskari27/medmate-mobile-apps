import type { Allergy, ProfileDraft } from '../types/profile';
import {
  ageLabel,
  ageYears,
  allergyLabel,
  birthdayLabel,
  completion,
  completionHint,
  devicePermissionOn,
  draftFrom,
  draftsMatch,
  emergencyShown,
  genderLabel,
  isAllergy,
  isBlood,
  isGender,
  profileInitials,
  profileInput,
  shownError,
  toggleAllergy,
  toggleBlood,
  toggleGender,
} from './profile';

const filled = {
  displayName: 'Asha Rao',
  email: 'asha@medmate.in',
  birthday: '1992-04-02',
  gender: 'female' as const,
  bloodGroup: 'O+' as const,
  allergies: ['penicillin' as const],
  allergyNote: 'ibuprofen',
  emergencyName: 'Rahul',
  emergencyPhone: '9845012345',
};

const draft: ProfileDraft = {
  displayName: 'Asha Rao',
  email: 'asha@medmate.in',
  birthday: '1992-04-02',
  gender: 'female',
  bloodGroup: 'O+',
  allergies: ['penicillin'],
  allergyNote: 'ibuprofen',
  emergencyName: 'Rahul',
  emergencyPhone: '9845012345',
};

describe('profile helpers', () => {
  it('uses the phone status, and the saved flag when the phone cannot report one', () => {
    const granted = { status: 'granted' as const, canAskAgain: true, known: true };
    const denied = { status: 'denied' as const, canAskAgain: false, known: true };
    const unknown = { status: 'undetermined' as const, canAskAgain: false, known: false };
    expect(devicePermissionOn(granted, false)).toBe(true);
    expect(devicePermissionOn(denied, true)).toBe(false);
    expect(devicePermissionOn(unknown, true)).toBe(true);
    expect(devicePermissionOn(undefined, false)).toBe(false);
  });

  it('builds initials, ages, and labels', () => {
    expect(profileInitials('   ')).toBe('');
    expect(profileInitials('Asha')).toBe('AS');
    expect(profileInitials('A')).toBe('A');
    expect(profileInitials('  Asha   Rao  ')).toBe('AR');
    expect(ageYears(null, '2026-11-29')).toBeNull();
    expect(ageYears('nope', '2026-11-29')).toBeNull();
    expect(ageYears('1992-04-02', 'nope')).toBeNull();
    expect(ageYears('2026-11-30', '2026-11-29')).toBeNull();
    expect(ageYears('2025-11-29', '2026-11-29')).toBe(1);
    expect(ageYears('2025-12-01', '2026-11-29')).toBe(0);
    expect(ageLabel(null)).toBeNull();
    expect(ageLabel(1)).toBe('1 year');
    expect(ageLabel(34)).toBe('34 years');
    expect(birthdayLabel('1992-04-02')).toContain('1992');
    expect(birthdayLabel('nope')).toBe('nope');
    expect(genderLabel('female')).toBe('Female');
    expect(genderLabel('male')).toBe('Male');
    expect(genderLabel('other')).toBe('Other');
    expect(allergyLabel('penicillin')).toBe('Penicillin');
    expect(allergyLabel('sulfa')).toBe('Sulfa drugs');
    expect(allergyLabel('aspirin')).toBe('Aspirin');
    expect(allergyLabel('painkillers')).toBe('Painkillers');
    expect(allergyLabel('none')).toBe('None known');
    expect(isGender('female')).toBe(true);
    expect(isGender('nope')).toBe(false);
    expect(isBlood('A+')).toBe(true);
    expect(isBlood('C+')).toBe(false);
    expect(isAllergy('sulfa')).toBe(true);
    expect(isAllergy('latex')).toBe(false);
    expect(emergencyShown('9845012345')).toBe('98450 12345');
    expect(shownError(null, 'fallback')).toBe('fallback');
    expect(shownError('down', 'fallback')).toBe('down');
  });

  it('measures completion and edits a draft', () => {
    const empty = completion({
      displayName: ' ',
      email: ' ',
      birthday: null,
      gender: null,
      bloodGroup: null,
      allergies: [],
      allergyNote: null,
      emergencyName: null,
      emergencyPhone: null,
    });
    expect(empty.percent).toBe(0);
    expect(completionHint(empty.missing)).toBe('Add your blood group and emergency contact');
    expect(completion(filled).percent).toBe(100);
    expect(completionHint([])).toBe('Your profile is complete');
    expect(completionHint(['your name'])).toBe('Add your name');
    const hole: string[] = [];
    hole.length = 1;
    expect(completionHint(hole)).toBe('Add the rest');
    expect(completionHint(['your name', 'your email'])).toBe('Add your name and your email');
    const next = draftFrom(filled);
    expect(draftsMatch(next, draft)).toBe(true);
    expect(draftsMatch({ ...draft, displayName: 'Priya' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, email: '' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, birthday: '' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, gender: null }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, bloodGroup: null }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, allergyNote: '' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, emergencyName: '' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, emergencyPhone: '' }, draft)).toBe(false);
    expect(draftsMatch({ ...draft, allergies: [] }, draft)).toBe(false);
    expect(
      profileInput({
        ...draft,
        email: ' ',
        emergencyPhone: ' ',
        allergies: ['nope' as Allergy, 'sulfa'],
      }),
    ).toEqual({
      displayName: 'Asha Rao',
      email: null,
      birthday: '1992-04-02',
      gender: 'female',
      bloodGroup: 'O+',
      allergies: ['sulfa'],
      allergyNote: 'ibuprofen',
      emergencyName: 'Rahul',
      emergencyPhone: null,
    });
    expect(toggleGender('female', 'female')).toBeNull();
    expect(toggleGender(null, 'male')).toBe('male');
    expect(toggleBlood('O+', 'O+')).toBeNull();
    expect(toggleBlood(null, 'A-')).toBe('A-');
    expect(toggleAllergy(['none'], 'none')).toEqual([]);
    expect(toggleAllergy(['penicillin'], 'none')).toEqual(['none']);
    expect(toggleAllergy(['penicillin', 'sulfa'], 'penicillin')).toEqual(['sulfa']);
    expect(toggleAllergy(['none'], 'aspirin')).toEqual(['aspirin']);
  });
});
