import { isIndianMobile } from '../../auth/utils/phone';
import type { PayoutKind, RiderProfile } from '../types/profile';

export type StepIndex = 0 | 1 | 2;

export type AboutDraft = {
  name: string;
  dob: string;
  emergency: string;
  referral: string;
};

export type IdentityDraft = {
  aadhaar: string;
  pan: string;
  policeConsent: boolean;
  selfieUri: string | null;
};

export type BankDraft = {
  kind: PayoutKind;
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  accepted: boolean;
};

const namePattern = /^[A-Za-z][A-Za-z .']{1,119}$/;
const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const referralPattern = /^[A-Za-z0-9]{4,16}$/;
const accountPattern = /^[0-9]{9,18}$/;
const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const upiPattern = /^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/;
const holderPattern = /^[A-Za-z][A-Za-z .']{1,79}$/;

export function formatDob(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function toIsoDate(dob: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function fromIsoDate(iso: string | null): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function nationalFromPhone(phone: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length >= 12) return digits.slice(2, 12);
  return digits.slice(0, 10);
}

export function aboutIssue(draft: AboutDraft, today: Date): string | null {
  const name = draft.name.trim();
  if (!name) return 'Full name is required';
  if (!namePattern.test(name)) return 'Full name is not valid';
  if (!draft.dob) return 'Date of birth is required';
  const iso = toIsoDate(draft.dob);
  if (!iso) return 'Date of birth is not valid';
  const age = yearsOld(iso, today);
  if (age < 0 || age > 120) return 'Date of birth is not valid';
  if (age < 18) return 'You must be 18 or older';
  if (!draft.emergency) return 'Emergency contact is required';
  if (!isIndianMobile(draft.emergency)) return 'Emergency contact is not valid';
  const referral = draft.referral.trim();
  if (referral && !referralPattern.test(referral)) return 'Referral code is not valid';
  return null;
}

export function identityIssue(draft: IdentityDraft, selfieOnFile: boolean): string | null {
  const aadhaar = draft.aadhaar.replace(/\D/g, '');
  if (!aadhaar) return 'Aadhaar number is required';
  if (!/^[0-9]{12}$/.test(aadhaar)) return 'Aadhaar number is not valid';
  const pan = draft.pan.trim().toUpperCase();
  if (!pan) return 'PAN is required';
  if (!panPattern.test(pan)) return 'PAN is not valid';
  if (!draft.policeConsent) return 'Police consent is required';
  if (!draft.selfieUri && !selfieOnFile) return 'A selfie is required';
  return null;
}

export function bankIssue(draft: BankDraft): string | null {
  if (draft.kind === 'bank') {
    const holder = draft.accountHolder.trim();
    if (!holder) return 'Account holder is required';
    if (!holderPattern.test(holder)) return 'Account holder is not valid';
    const account = draft.accountNumber.replace(/\D/g, '');
    if (!account) return 'Account number is required';
    if (!accountPattern.test(account)) return 'Account number is not valid';
    const ifsc = draft.ifsc.trim().toUpperCase();
    if (!ifsc) return 'IFSC is required';
    if (!ifscPattern.test(ifsc)) return 'IFSC is not valid';
  } else {
    const upi = draft.upiId.trim();
    if (!upi) return 'UPI ID is required';
    if (!upiPattern.test(upi)) return 'UPI ID is not valid';
  }
  if (!draft.accepted) return 'Payout confirmation is required';
  return null;
}

export function visibleIssue(issue: string | null): string | null {
  if (!issue || issue.endsWith('is required')) return null;
  return issue;
}

export function aboutFrom(profile: RiderProfile): AboutDraft {
  return {
    name: profile.name ?? '',
    dob: fromIsoDate(profile.dateOfBirth),
    emergency: nationalFromPhone(profile.emergencyPhone),
    referral: profile.referralCode ?? '',
  };
}

export function identityFrom(profile: RiderProfile): IdentityDraft {
  return {
    aadhaar: profile.aadhaarNumber ?? '',
    pan: profile.panNumber ?? '',
    policeConsent: profile.policeConsent,
    selfieUri: null,
  };
}

export function bankFrom(profile: RiderProfile): BankDraft {
  return {
    kind: profile.payoutKind ?? 'bank',
    accountHolder: profile.accountHolder ?? '',
    accountNumber: profile.accountNumber ?? '',
    ifsc: profile.ifsc ?? '',
    upiId: profile.upiId ?? '',
    accepted: profile.payoutAccepted,
  };
}

export function resumeStep(profile: RiderProfile, today: Date): StepIndex {
  if (aboutIssue(aboutFrom(profile), today)) return 0;
  if (identityIssue(identityFrom(profile), profile.photoCount > 0)) return 1;
  return 2;
}

function yearsOld(iso: string, today: Date): number {
  const [yearText, monthText, dayText] = iso.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  let age = today.getFullYear() - year;
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}
