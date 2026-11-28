export const genders = ['female', 'male', 'other'] as const;
export type Gender = (typeof genders)[number];

export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof bloodGroups)[number];

export const allergyChoices = ['penicillin', 'sulfa', 'aspirin', 'painkillers', 'none'] as const;
export type Allergy = (typeof allergyChoices)[number];

export type CustomerProfile = {
  displayName: string;
  email: string | null;
  birthday: string | null;
  gender: Gender | null;
  bloodGroup: BloodGroup | null;
  allergies: Allergy[];
  allergyNote: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
};

export type ProfileDraft = {
  displayName: string;
  email: string;
  birthday: string;
  gender: Gender | null;
  bloodGroup: BloodGroup | null;
  allergies: Allergy[];
  allergyNote: string;
  emergencyName: string;
  emergencyPhone: string;
};

export type ProfileInput = {
  displayName: string;
  email: string | null;
  birthday: string | null;
  gender: Gender | null;
  bloodGroup: BloodGroup | null;
  allergies: Allergy[];
  allergyNote: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
};

export type PartnerInterest = {
  pharmacyName: string;
  area: string;
  phone: string;
};

export const devicePermissionIds = ['location', 'notifications', 'camera'] as const;
export type DevicePermissionId = (typeof devicePermissionIds)[number];

export const consentIds = ['health', 'usage', 'offers', 'payments'] as const;
export type ConsentId = (typeof consentIds)[number];

export type PrivacySettings = {
  permissions: Record<DevicePermissionId, boolean>;
  consents: Record<ConsentId, boolean>;
};
