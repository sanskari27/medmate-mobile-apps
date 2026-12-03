import type { IconName } from '@medmate/base-components';

export const riderEyebrow = 'MedMate Rider';

export const riderHeadingLead = 'Deliver medicines.';

export const riderHeadingRest = 'Earn on your terms.';

export const riderBody =
  'Join riders who bring medicines from neighbourhood pharmacies to people at home in Bengaluru.';

export type RiderBenefit = {
  title: string;
  body: string;
  icon: IconName | 'rupee';
};

export const riderBenefits: readonly RiderBenefit[] = [
  {
    title: 'Weekly payouts, cash-out any day',
    body: 'Or a fixed monthly salary if you join as an employee',
    icon: 'rupee',
  },
  {
    title: 'Accident insurance while you ride',
    body: 'Paid by MedMate. Full cover shown before you sign',
    icon: 'shield',
  },
  {
    title: 'Choose your hours',
    body: 'Book slots that suit you, no penalty for traffic or rain',
    icon: 'clock',
  },
  {
    title: 'Deliver care, not just parcels',
    body: 'Medicines for neighbours who need them today',
    icon: 'heart',
  },
];

export const signInHeading = 'Sign in or join';

export const phoneLabel = 'Mobile number';

export const phoneHint =
  'Use the number linked to your Aadhaar. We send a 6-digit code to sign you in.';

export const languageLabel = 'English';

export const getCodeLabel = 'Get code';

export const otpHeadingLead = 'Enter the';

export const otpHeadingAccent = '6-digit code';

export function otpSubheading(phone: string): string {
  return `Sent by SMS to ${phone}`;
}

export const otpSafety =
  "MedMate will never call you to ask for this code. Don't share it with anyone.";

export const pinModeMessage = 'This number uses a PIN. Sign in from the pharmacy app.';
