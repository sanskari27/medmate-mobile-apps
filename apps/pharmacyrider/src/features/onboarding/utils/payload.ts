import { toE164 } from '../../auth/utils/phone';
import type { ProfileSave, RiderProfile } from '../types/profile';
import type { AboutDraft, BankDraft, IdentityDraft, StepIndex } from './draft';
import { toIsoDate } from './draft';

export function stepPayload(
  step: StepIndex,
  about: AboutDraft,
  identity: IdentityDraft,
  bank: BankDraft,
  profile: RiderProfile,
  pin: { latitude: number; longitude: number } | null,
): ProfileSave {
  if (step === 0) {
    return {
      name: about.name.trim(),
      dateOfBirth: toIsoDate(about.dob) ?? '',
      emergencyPhone: toE164(about.emergency),
      referralCode: about.referral.trim(),
    };
  }
  if (step === 1) {
    const body: ProfileSave = { policeConsent: identity.policeConsent };
    if (!profile.aadhaarNumber) body.aadhaarNumber = identity.aadhaar.replace(/\D/g, '');
    if (!profile.panNumber) body.panNumber = identity.pan.trim().toUpperCase();
    if (identity.selfieUri && profile.photoCount === 0) {
      body.selfie = { uri: identity.selfieUri, name: 'selfie.jpg', type: 'image/jpeg' };
      body.latitude = pin?.latitude ?? 0;
      body.longitude = pin?.longitude ?? 0;
    }
    return body;
  }
  if (bank.kind === 'upi') {
    return { payoutKind: 'upi', upiId: bank.upiId.trim(), payoutAccepted: bank.accepted };
  }
  return {
    payoutKind: 'bank',
    accountHolder: bank.accountHolder.trim(),
    accountNumber: bank.accountNumber.replace(/\D/g, ''),
    ifsc: bank.ifsc.trim().toUpperCase(),
    payoutAccepted: bank.accepted,
  };
}
