export type OtpMode = 'otp' | 'pin';

export type Account = {
  id: string;
  accountType: string;
  phone: string;
  email: string | null;
  displayName: string | null;
  pharmacyId: string | null;
  pharmacyRole: string | null;
  verificationStatus: string | null;
  subtypes: string[];
  permissions: string[];
  pinSetupRequired: boolean;
  disabled: boolean;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  account: Account;
};

export function isOtpMode(value: unknown): value is OtpMode {
  return value === 'otp' || value === 'pin';
}
