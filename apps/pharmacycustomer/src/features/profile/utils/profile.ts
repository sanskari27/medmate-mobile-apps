import type { PermissionSnapshot } from '../../../services/permissions';
import { formatBirthday, parseIso } from '../../care/utils/birthday';
import { formatNational, storedNationalDigits } from '../../../utils/phone';
import type {
  Allergy,
  BloodGroup,
  CustomerProfile,
  Gender,
  ProfileDraft,
  ProfileInput,
} from '../types/profile';
import { allergyChoices, bloodGroups, genders } from '../types/profile';

const completionSlots = 6;

export function devicePermissionOn(
  reading: PermissionSnapshot | undefined,
  saved: boolean,
): boolean {
  if (reading === undefined || !reading.known) return saved;
  return reading.status === 'granted';
}

export function profileInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  const first = words[0];
  if (first === undefined) return '';
  const second = words[1];
  if (second !== undefined) return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  return first.slice(0, 2).toUpperCase();
}

export function ageYears(birthday: string | null, today: string): number | null {
  const born = birthday === null ? null : parseIso(birthday);
  const now = parseIso(today);
  if (born === null || now === null) return null;
  let years = now.year - born.year;
  if (now.month < born.month || (now.month === born.month && now.day < born.day)) years -= 1;
  return years < 0 ? null : years;
}

export function ageLabel(years: number | null): string | null {
  if (years === null) return null;
  return years === 1 ? '1 year' : `${years} years`;
}

export function birthdayLabel(birthday: string): string {
  return formatBirthday(birthday) ?? birthday;
}

export function completion(profile: CustomerProfile): { percent: number; missing: string[] } {
  const missing: string[] = [];
  let filled = 0;
  if (profile.displayName.trim().length > 0) filled += 1;
  else missing.push('your name');
  if (filledEmail(profile.email)) filled += 1;
  else missing.push('your email');
  if (profile.birthday) filled += 1;
  else missing.push('your date of birth');
  if (profile.gender) filled += 1;
  else missing.push('your gender');
  if (profile.bloodGroup) filled += 1;
  else missing.push('your blood group');
  if (profile.emergencyName && profile.emergencyPhone) filled += 1;
  else missing.push('your emergency contact');
  return { percent: Math.round((filled / completionSlots) * 100), missing };
}

export function completionHint(missing: string[]): string {
  const blood = missing.includes('your blood group');
  const emergency = missing.includes('your emergency contact');
  if (blood && emergency) return 'Add your blood group and emergency contact';
  if (missing.length === 0) return 'Your profile is complete';
  if (missing.length === 1) {
    const only = missing[0] ?? 'the rest';
    return `Add ${only}`;
  }
  return `Add ${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}`;
}

export function draftFrom(profile: CustomerProfile): ProfileDraft {
  return {
    displayName: profile.displayName,
    email: profile.email ?? '',
    birthday: profile.birthday ?? '',
    gender: profile.gender,
    bloodGroup: profile.bloodGroup,
    allergies: [...profile.allergies],
    allergyNote: profile.allergyNote ?? '',
    emergencyName: profile.emergencyName ?? '',
    emergencyPhone: storedNationalDigits(profile.emergencyPhone ?? ''),
  };
}

export function draftsMatch(left: ProfileDraft, right: ProfileDraft): boolean {
  return (
    left.displayName === right.displayName &&
    left.email === right.email &&
    left.birthday === right.birthday &&
    left.gender === right.gender &&
    left.bloodGroup === right.bloodGroup &&
    left.allergyNote === right.allergyNote &&
    left.emergencyName === right.emergencyName &&
    left.emergencyPhone === right.emergencyPhone &&
    left.allergies.join(',') === right.allergies.join(',')
  );
}

export function toggleGender(current: Gender | null, next: Gender): Gender | null {
  return current === next ? null : next;
}

export function toggleBlood(current: BloodGroup | null, next: BloodGroup): BloodGroup | null {
  return current === next ? null : next;
}

export function toggleAllergy(current: readonly Allergy[], next: Allergy): Allergy[] {
  if (next === 'none') return current.length === 1 && current[0] === 'none' ? [] : ['none'];
  const withoutNone = current.filter((item) => item !== 'none');
  if (withoutNone.includes(next)) return withoutNone.filter((item) => item !== next);
  return [...withoutNone, next];
}

export function profileInput(draft: ProfileDraft): ProfileInput {
  const phone = draft.emergencyPhone.trim();
  return {
    displayName: draft.displayName.trim(),
    email: blank(draft.email),
    birthday: blank(draft.birthday),
    gender: draft.gender,
    bloodGroup: draft.bloodGroup,
    allergies: draft.allergies.filter((item) => allergyChoices.includes(item)),
    allergyNote: blank(draft.allergyNote),
    emergencyName: blank(draft.emergencyName),
    emergencyPhone: phone.length === 0 ? null : phone,
  };
}

export function genderLabel(gender: Gender): string {
  if (gender === 'female') return 'Female';
  if (gender === 'male') return 'Male';
  return 'Other';
}

export function allergyLabel(allergy: Allergy): string {
  if (allergy === 'penicillin') return 'Penicillin';
  if (allergy === 'sulfa') return 'Sulfa drugs';
  if (allergy === 'aspirin') return 'Aspirin';
  if (allergy === 'painkillers') return 'Painkillers';
  return 'None known';
}

export function isGender(value: string): value is Gender {
  return genders.some((gender) => gender === value);
}

export function isBlood(value: string): value is BloodGroup {
  return bloodGroups.some((group) => group === value);
}

export function isAllergy(value: string): value is Allergy {
  return allergyChoices.some((allergy) => allergy === value);
}

export function emergencyShown(phone: string): string {
  return formatNational(storedNationalDigits(phone));
}

export function shownError(error: string | null, fallback: string): string {
  return error === null ? fallback : error;
}

function filledEmail(email: string | null): boolean {
  return email !== null && email.trim().length > 0;
}

function blank(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
