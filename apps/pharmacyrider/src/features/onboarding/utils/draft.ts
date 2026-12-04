import { isIndianMobile } from '../../auth/utils/phone';
import type { GeoPhoto, PayoutKind, RiderProfile, SelfieFile } from '../types/profile';

export type StepIndex = 0 | 1 | 2 | 3;

export type AboutDraft = {
  name: string;
  email: string;
  dob: string;
  emergency: string;
  referral: string;
};

export const photoMin = 2;
export const photoMax = 5;

export type IdentityOnFile = {
  aadhaarDocument: boolean;
  panDocument: boolean;
  drivingLicenceDocument: boolean;
  rcDocument: boolean;
  insuranceDocument: boolean;
  photoCount: number;
};

export type DocumentSlot = 'aadhaar' | 'pan' | 'drivingLicence' | 'rc' | 'insurance';

export type IdentityDraft = {
  aadhaar: string;
  pan: string;
  aadhaarDocument: SelfieFile | null;
  panDocument: SelfieFile | null;
  drivingLicenceDocument: SelfieFile | null;
  rcDocument: SelfieFile | null;
  insuranceDocument: SelfieFile | null;
  policeConsent: boolean;
  photos: GeoPhoto[];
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
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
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
  const email = draft.email.trim();
  if (!email) return 'Email is required';
  if (!emailPattern.test(email)) return 'Email is not valid';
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

export function identityIssue(draft: IdentityDraft, onFile: IdentityOnFile): string | null {
  const aadhaar = draft.aadhaar.replace(/\D/g, '');
  if (!aadhaar) return 'Aadhaar number is required';
  if (!/^[0-9]{12}$/.test(aadhaar)) return 'Aadhaar number is not valid';
  if (!draft.aadhaarDocument && !onFile.aadhaarDocument) return 'Aadhaar document is required';
  const pan = draft.pan.trim().toUpperCase();
  if (!pan) return 'PAN is required';
  if (!panPattern.test(pan)) return 'PAN is not valid';
  if (!draft.panDocument && !onFile.panDocument) return 'PAN document is required';
  if (!draft.drivingLicenceDocument && !onFile.drivingLicenceDocument) {
    return 'Driving licence is required';
  }
  if (!draft.rcDocument && !onFile.rcDocument) return 'RC is required';
  if (!draft.policeConsent) return 'Police consent is required';
  if (onFile.photoCount === 0 && draft.photos.length === 0) return 'Photos are required';
  if (onFile.photoCount === 0 && draft.photos.length < photoMin) return 'Add at least 2 photos';
  if (onFile.photoCount + draft.photos.length > photoMax) return 'You can add up to 5 photos';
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

export function workIssue(partnerType: string): string | null {
  if (partnerType === 'DELIVERY_PARTNER' || partnerType === 'MEDMATE_EMPLOYEE') return null;
  return 'Choose how you want to work';
}

export function chosenWork(saved: string | null | undefined): string {
  if (saved === 'MEDMATE_EMPLOYEE') return saved;
  return 'DELIVERY_PARTNER';
}

export function mergeWork(current: string, saved: RiderProfile): string {
  if (saved.partnerType === 'DELIVERY_PARTNER' || saved.partnerType === 'MEDMATE_EMPLOYEE') {
    return saved.partnerType;
  }
  if (current === 'DELIVERY_PARTNER' || current === 'MEDMATE_EMPLOYEE') return current;
  return 'DELIVERY_PARTNER';
}

export function profileGap(
  partnerType: string,
  about: AboutDraft,
  identity: IdentityDraft,
  bank: BankDraft,
  onFile: IdentityOnFile,
  today: Date,
): { step: StepIndex; issue: string } | null {
  const workGap = workIssue(partnerType);
  if (workGap) return { step: 0, issue: workGap };
  const aboutGap = aboutIssue(about, today);
  if (aboutGap) return { step: 1, issue: aboutGap };
  const identityGap = identityIssue(identity, onFile);
  if (identityGap) return { step: 2, issue: identityGap };
  const bankGap = bankIssue(bank);
  if (bankGap) return { step: 3, issue: bankGap };
  return null;
}

export function keptOnFile(current: IdentityOnFile, saved: RiderProfile): IdentityOnFile {
  return {
    aadhaarDocument: current.aadhaarDocument || saved.aadhaarDocument,
    panDocument: current.panDocument || saved.panDocument,
    drivingLicenceDocument: current.drivingLicenceDocument || saved.drivingLicenceDocument,
    rcDocument: current.rcDocument || saved.rcDocument,
    insuranceDocument: current.insuranceDocument || saved.insuranceDocument,
    photoCount: Math.max(current.photoCount, saved.photoCount),
  };
}

export function aboutFrom(profile: RiderProfile): AboutDraft {
  return {
    name: profile.name ?? '',
    email: profile.email ?? '',
    dob: fromIsoDate(profile.dateOfBirth),
    emergency: nationalFromPhone(profile.emergencyPhone),
    referral: profile.referralCode ?? '',
  };
}

export function identityFrom(profile: RiderProfile): IdentityDraft {
  return {
    aadhaar: profile.aadhaarNumber ?? '',
    pan: profile.panNumber ?? '',
    aadhaarDocument: null,
    panDocument: null,
    drivingLicenceDocument: null,
    rcDocument: null,
    insuranceDocument: null,
    policeConsent: profile.policeConsent,
    photos: [],
  };
}

export function mergeAbout(current: AboutDraft, saved: RiderProfile): AboutDraft {
  const next = aboutFrom(saved);
  return {
    name: next.name || current.name,
    email: next.email || current.email,
    dob: next.dob || current.dob,
    emergency: next.emergency || current.emergency,
    referral: next.referral || current.referral,
  };
}

export function mergeIdentity(current: IdentityDraft, saved: RiderProfile): IdentityDraft {
  const next = identityFrom(saved);
  return {
    ...current,
    aadhaar: next.aadhaar || current.aadhaar,
    pan: next.pan || current.pan,
    policeConsent: next.policeConsent || current.policeConsent,
  };
}

export function mergeBank(current: BankDraft, saved: RiderProfile): BankDraft {
  const next = bankFrom(saved);
  return {
    kind: saved.payoutKind ? next.kind : current.kind,
    accountHolder: next.accountHolder || current.accountHolder,
    accountNumber: next.accountNumber || current.accountNumber,
    ifsc: next.ifsc || current.ifsc,
    upiId: next.upiId || current.upiId,
    accepted: next.accepted || current.accepted,
  };
}

export function withDocument(
  draft: IdentityDraft,
  slot: DocumentSlot,
  file: SelfieFile,
): IdentityDraft {
  if (slot === 'aadhaar') return { ...draft, aadhaarDocument: file };
  if (slot === 'pan') return { ...draft, panDocument: file };
  if (slot === 'drivingLicence') return { ...draft, drivingLicenceDocument: file };
  if (slot === 'rc') return { ...draft, rcDocument: file };
  return { ...draft, insuranceDocument: file };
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
  if (workIssue(profile.partnerType ?? '')) return 0;
  if (aboutIssue(aboutFrom(profile), today)) return 1;
  if (
    identityIssue(identityFrom(profile), {
      aadhaarDocument: profile.aadhaarDocument,
      panDocument: profile.panDocument,
      drivingLicenceDocument: profile.drivingLicenceDocument,
      rcDocument: profile.rcDocument,
      insuranceDocument: profile.insuranceDocument,
      photoCount: profile.photoCount,
    })
  ) {
    return 2;
  }
  return 3;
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
