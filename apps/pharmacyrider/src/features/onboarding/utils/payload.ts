import { toE164 } from '../../auth/utils/phone';
import type { ProfileSave } from '../types/profile';
import type { AboutDraft, BankDraft, IdentityDraft, StepIndex } from './draft';
import { toIsoDate } from './draft';

export function stepPayload(
  step: StepIndex,
  partnerType: string,
  about: AboutDraft,
  identity: IdentityDraft,
  bank: BankDraft,
): ProfileSave {
  if (step === 0) {
    return {
      partnerType: partnerType === 'MEDMATE_EMPLOYEE' ? 'MEDMATE_EMPLOYEE' : 'DELIVERY_PARTNER',
    };
  }
  if (step === 1) {
    return {
      name: about.name.trim(),
      email: about.email.trim(),
      dateOfBirth: toIsoDate(about.dob) ?? '',
      emergencyPhone: toE164(about.emergency),
      referralCode: about.referral.trim(),
    };
  }
  if (step === 2) {
    const body: ProfileSave = {
      policeConsent: identity.policeConsent,
      aadhaarNumber: identity.aadhaar.replace(/\D/g, ''),
      panNumber: identity.pan.trim().toUpperCase(),
    };
    if (identity.aadhaarDocument) body.aadhaarDocument = identity.aadhaarDocument;
    if (identity.panDocument) body.panDocument = identity.panDocument;
    if (identity.drivingLicenceDocument)
      body.drivingLicenceDocument = identity.drivingLicenceDocument;
    if (identity.rcDocument) body.rcDocument = identity.rcDocument;
    if (identity.insuranceDocument) body.insuranceDocument = identity.insuranceDocument;
    if (identity.photos.length > 0) body.photos = identity.photos;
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
