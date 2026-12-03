export type VerificationStatus = 'incomplete' | 'pending' | 'approved' | 'rejected';

export type PayoutKind = 'bank' | 'upi';

export type RiderProfile = {
  verificationStatus: VerificationStatus;
  name: string | null;
  dateOfBirth: string | null;
  emergencyPhone: string | null;
  referralCode: string | null;
  aadhaarNumber: string | null;
  panNumber: string | null;
  policeConsent: boolean;
  payoutKind: PayoutKind | null;
  accountHolder: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  upiId: string | null;
  payoutAccepted: boolean;
  photoCount: number;
  reviewComment: string | null;
};

export type SelfieFile = {
  uri: string;
  name: string;
  type: string;
};

export function emptyProfile(overrides: Partial<RiderProfile> = {}): RiderProfile {
  return {
    verificationStatus: 'incomplete',
    name: null,
    dateOfBirth: null,
    emergencyPhone: null,
    referralCode: null,
    aadhaarNumber: null,
    panNumber: null,
    policeConsent: false,
    payoutKind: null,
    accountHolder: null,
    accountNumber: null,
    ifsc: null,
    upiId: null,
    payoutAccepted: false,
    photoCount: 0,
    reviewComment: null,
    ...overrides,
  };
}

export type ProfileSave = {
  name?: string;
  dateOfBirth?: string;
  emergencyPhone?: string;
  referralCode?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  policeConsent?: boolean;
  payoutKind?: PayoutKind;
  accountHolder?: string;
  accountNumber?: string;
  ifsc?: string;
  upiId?: string;
  payoutAccepted?: boolean;
  selfie?: SelfieFile;
  latitude?: number;
  longitude?: number;
};
