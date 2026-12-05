import { ApiError } from '../../../services/api/problem';
import { isRecord } from '../../../utils/record';
import type { PartnerType, PayoutKind, RiderProfile, VerificationStatus } from '../types/profile';

const statuses: readonly VerificationStatus[] = ['incomplete', 'pending', 'approved', 'rejected'];

export function parseProfile(value: unknown): RiderProfile {
  const record = isRecord(value) ? value : {};
  const verificationStatus = asStatus(record.verificationStatus);
  if (!verificationStatus) {
    throw new ApiError(500, 'Unexpected response', 'Profile was not accepted');
  }
  const photos = Array.isArray(record.photos) ? record.photos : [];
  const documents = isRecord(record.documents) ? record.documents : {};
  return {
    verificationStatus,
    partnerType: asPartner(record.partnerType),
    name: asText(record.name),
    email: asText(record.email),
    dateOfBirth: asText(record.dateOfBirth),
    emergencyPhone: asText(record.emergencyPhone),
    referralCode: asText(record.referralCode),
    aadhaarNumber: asText(record.aadhaarNumber),
    panNumber: asText(record.panNumber),
    policeConsent: record.policeConsent === true,
    payoutKind: asPayout(record.payoutKind),
    accountHolder: asText(record.accountHolder),
    accountNumber: asText(record.accountNumber),
    ifsc: asText(record.ifsc),
    upiId: asText(record.upiId),
    payoutAccepted: record.payoutAccepted === true,
    aadhaarDocument: documents.aadhaar === true,
    panDocument: documents.pan === true,
    drivingLicenceDocument: documents.drivingLicence === true,
    rcDocument: documents.registrationCertificate === true || documents.rc === true,
    insuranceDocument: documents.insurance === true,
    photoCount: photos.length,
    reviewComment: asText(record.reviewComment),
    online: record.online === true,
  };
}

function asStatus(value: unknown): VerificationStatus | null {
  return statuses.find((status) => status === value) ?? null;
}

function asPayout(value: unknown): PayoutKind | null {
  if (value === 'bank' || value === 'upi') return value;
  return null;
}

function asPartner(value: unknown): PartnerType | null {
  if (typeof value !== 'string') return null;
  const partner = value.trim();
  if (partner === 'DELIVERY_PARTNER' || partner === 'MEDMATE_EMPLOYEE') return partner;
  return null;
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}
