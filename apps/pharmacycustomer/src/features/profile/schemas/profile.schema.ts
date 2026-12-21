import { isRecord } from '../../../utils/record';
import type {
  Allergy,
  BloodGroup,
  CustomerProfile,
  Gender,
  PrivacySettings,
} from '../types/profile';
import { consentIds, devicePermissionIds } from '../types/profile';
import { isAllergy, isBlood, isGender } from '../utils/profile';

const rejected = 'Profile could not be read';

export function parseProfile(payload: unknown): CustomerProfile {
  const profile = readBody(payload, 'profile');
  return {
    displayName: readName(profile),
    email: readNullable(profile, 'email'),
    birthday: readNullable(profile, 'birthday'),
    gender: readChoice(profile, 'gender', isGender),
    bloodGroup: readChoice(profile, 'bloodGroup', isBlood),
    allergies: readAllergies(profile.allergies),
    allergyNote: readNullable(profile, 'allergyNote'),
    emergencyName: readNullable(profile, 'emergencyName'),
    emergencyPhone: readNullable(profile, 'emergencyPhone'),
  };
}

export function parsePrivacy(payload: unknown): PrivacySettings {
  const privacy = readBody(payload, 'privacy');
  return {
    permissions: readFlags(privacy.permissions, devicePermissionIds),
    consents: readFlags(privacy.consents, consentIds),
  };
}

function readFlags<T extends string>(value: unknown, keys: readonly T[]): Record<T, boolean> {
  if (!isRecord(value)) throw new Error(rejected);
  const flags = {} as Record<T, boolean>;
  for (const key of keys) {
    const flag = value[key];
    if (typeof flag !== 'boolean') throw new Error(rejected);
    flags[key] = flag;
  }
  return flags;
}

export function parseInterest(payload: unknown): string {
  if (!isRecord(payload) || typeof payload.id !== 'string' || payload.id.length === 0) {
    throw new Error(rejected);
  }
  return payload.id;
}

function readBody(payload: unknown, key: string): Record<string, unknown> {
  if (!isRecord(payload) || !isRecord(payload[key])) throw new Error(rejected);
  return payload[key];
}

function readName(payload: Record<string, unknown>): string {
  const value = payload.displayName;
  if (value === null) return '';
  if (typeof value !== 'string') throw new Error(rejected);
  return value;
}

function readNullable(payload: Record<string, unknown>, key: string): string | null {
  const value = payload[key];
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(rejected);
  return value;
}

function readChoice<T extends Gender | BloodGroup>(
  payload: Record<string, unknown>,
  key: string,
  accept: (value: string) => value is T,
): T | null {
  const value = readNullable(payload, key);
  if (value === null) return null;
  if (!accept(value)) throw new Error(rejected);
  return value;
}

function readAllergies(value: unknown): Allergy[] {
  if (!Array.isArray(value)) throw new Error(rejected);
  return value.map((item) => {
    if (typeof item !== 'string' || !isAllergy(item)) throw new Error(rejected);
    return item;
  });
}
