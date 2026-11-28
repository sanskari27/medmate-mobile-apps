import { isRecord } from '../../../utils/record';
import type { Allergy, BloodGroup, ConsentId, CustomerProfile, DevicePermissionId, Gender, PrivacySettings } from '../types/profile';
import { consentIds, devicePermissionIds } from '../types/profile';
import { isAllergy, isBlood, isGender } from '../utils/profile';

const rejected = 'Profile could not be read';

export function parseProfile(payload: unknown): CustomerProfile {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    displayName: readString(payload, 'displayName'),
    email: readNullable(payload, 'email'),
    birthday: readNullable(payload, 'birthday'),
    gender: readChoice(payload, 'gender', isGender),
    bloodGroup: readChoice(payload, 'bloodGroup', isBlood),
    allergies: readAllergies(payload.allergies),
    allergyNote: readNullable(payload, 'allergyNote'),
    emergencyName: readNullable(payload, 'emergencyName'),
    emergencyPhone: readNullable(payload, 'emergencyPhone'),
  };
}

export function parsePrivacy(payload: unknown): PrivacySettings {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    permissions: readFlags(payload.permissions, devicePermissionIds),
    consents: readFlags(payload.consents, consentIds),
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

function readString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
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
