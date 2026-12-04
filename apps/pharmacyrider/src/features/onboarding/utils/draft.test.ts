import { emptyProfile } from '../types/profile';
import {
  aboutFrom,
  aboutIssue,
  bankFrom,
  bankIssue,
  formatDob,
  fromIsoDate,
  identityFrom,
  identityIssue,
  mergeAbout,
  mergeBank,
  mergeIdentity,
  nationalFromPhone,
  chosenWork,
  keptOnFile,
  mergeWork,
  profileGap,
  resumeStep,
  workIssue,
  toIsoDate,
  withDocument,
  type AboutDraft,
  type BankDraft,
  type IdentityDraft,
} from './draft';

const today = new Date(2026, 11, 4);

const about: AboutDraft = {
  name: 'Imran Pasha',
  email: 'imran@medmate.in',
  dob: '15/01/1990',
  emergency: '9845012345',
  referral: 'MMIP421',
};

const file = { uri: 'file://card.jpg', name: 'card.jpg', type: 'image/jpeg' };
const onFile = {
  aadhaarDocument: false,
  panDocument: false,
  drivingLicenceDocument: false,
  rcDocument: false,
  insuranceDocument: false,
  photoCount: 0,
};
const photos = [
  { file, latitude: 12.9, longitude: 77.6 },
  { file, latitude: 12.91, longitude: 77.61 },
];

const identity: IdentityDraft = {
  aadhaar: '123456789012',
  pan: 'ABCDE1234F',
  aadhaarDocument: file,
  panDocument: file,
  drivingLicenceDocument: file,
  rcDocument: file,
  insuranceDocument: file,
  policeConsent: true,
  photos,
};

const bank: BankDraft = {
  kind: 'bank',
  accountHolder: 'Imran Pasha',
  accountNumber: '123456789012',
  ifsc: 'HDFC0001234',
  upiId: '',
  accepted: true,
};

describe('onboarding draft', () => {
  it('formats a date of birth and reads it back', () => {
    expect(formatDob('1')).toBe('1');
    expect(formatDob('1501')).toBe('15/01');
    expect(formatDob('15/01/1990xx')).toBe('15/01/1990');
    expect(toIsoDate('15/01/1990')).toBe('1990-01-15');
    expect(toIsoDate('31/02/1990')).toBeNull();
    expect(toIsoDate('1990-01-15')).toBeNull();
    expect(fromIsoDate('1990-01-15')).toBe('15/01/1990');
    expect(fromIsoDate(null)).toBe('');
    expect(fromIsoDate('15/01/1990')).toBe('');
    expect(nationalFromPhone(null)).toBe('');
    expect(nationalFromPhone('+919845012345')).toBe('9845012345');
    expect(nationalFromPhone('9845012345')).toBe('9845012345');
  });

  it('accepts a complete about step and rejects each invalid field', () => {
    expect(aboutIssue(about, today)).toBeNull();
    expect(aboutIssue({ ...about, name: ' ' }, today)).toBe('Full name is required');
    expect(aboutIssue({ ...about, name: '1' }, today)).toBe('Full name is not valid');
    expect(aboutIssue({ ...about, email: ' ' }, today)).toBe('Email is required');
    expect(aboutIssue({ ...about, email: 'imran' }, today)).toBe('Email is not valid');
    expect(aboutIssue({ ...about, dob: '' }, today)).toBe('Date of birth is required');
    expect(aboutIssue({ ...about, dob: '31/02/1990' }, today)).toBe('Date of birth is not valid');
    expect(aboutIssue({ ...about, dob: '01/01/1900' }, today)).toBe('Date of birth is not valid');
    expect(aboutIssue({ ...about, dob: '05/12/2008' }, today)).toBe('You must be 18 or older');
    expect(aboutIssue({ ...about, dob: '04/12/2008' }, today)).toBeNull();
    expect(aboutIssue({ ...about, emergency: '' }, today)).toBe('Emergency contact is required');
    expect(aboutIssue({ ...about, emergency: '123' }, today)).toBe(
      'Emergency contact is not valid',
    );
    expect(aboutIssue({ ...about, referral: 'no' }, today)).toBe('Referral code is not valid');
    expect(workIssue('DELIVERY_PARTNER')).toBeNull();
    expect(workIssue('MEDMATE_EMPLOYEE')).toBeNull();
    expect(workIssue('retired')).toBe('Choose how you want to work');
    expect(chosenWork('DELIVERY_PARTNER')).toBe('DELIVERY_PARTNER');
    expect(chosenWork(null)).toBe('DELIVERY_PARTNER');
    expect(chosenWork('retired')).toBe('DELIVERY_PARTNER');
    expect(chosenWork('MEDMATE_EMPLOYEE')).toBe('MEDMATE_EMPLOYEE');
    expect(mergeWork('DELIVERY_PARTNER', emptyProfile({ partnerType: 'MEDMATE_EMPLOYEE' }))).toBe(
      'MEDMATE_EMPLOYEE',
    );
    expect(mergeWork('DELIVERY_PARTNER', emptyProfile())).toBe('DELIVERY_PARTNER');
    expect(mergeWork('MEDMATE_EMPLOYEE', emptyProfile())).toBe('MEDMATE_EMPLOYEE');
    expect(mergeWork('retired', emptyProfile())).toBe('DELIVERY_PARTNER');
    expect(profileGap('DELIVERY_PARTNER', about, identity, bank, onFile, today)).toBeNull();
    expect(profileGap('', about, identity, bank, onFile, today)).toEqual({
      step: 0,
      issue: 'Choose how you want to work',
    });
    expect(
      profileGap('DELIVERY_PARTNER', { ...about, email: '' }, identity, bank, onFile, today),
    ).toEqual({
      step: 1,
      issue: 'Email is required',
    });
    expect(
      profileGap('DELIVERY_PARTNER', about, { ...identity, rcDocument: null }, bank, onFile, today),
    ).toEqual({
      step: 2,
      issue: 'RC is required',
    });
    expect(
      profileGap('DELIVERY_PARTNER', about, identity, { ...bank, accepted: false }, onFile, today),
    ).toEqual({
      step: 3,
      issue: 'Payout confirmation is required',
    });
    expect(
      keptOnFile(
        onFile,
        emptyProfile({
          aadhaarDocument: true,
          panDocument: true,
          drivingLicenceDocument: true,
          rcDocument: true,
          insuranceDocument: true,
          photoCount: 2,
        }),
      ),
    ).toEqual({
      aadhaarDocument: true,
      panDocument: true,
      drivingLicenceDocument: true,
      rcDocument: true,
      insuranceDocument: true,
      photoCount: 2,
    });
    expect(
      keptOnFile(
        {
          ...onFile,
          aadhaarDocument: true,
          panDocument: true,
          drivingLicenceDocument: true,
          rcDocument: true,
          insuranceDocument: true,
          photoCount: 3,
        },
        emptyProfile(),
      ).photoCount,
    ).toBe(3);
  });

  it('accepts identity and bank details', () => {
    expect(identityIssue(identity, onFile)).toBeNull();
    expect(identityIssue({ ...identity, aadhaar: '' }, onFile)).toBe('Aadhaar number is required');
    expect(identityIssue({ ...identity, aadhaar: '123' }, onFile)).toBe(
      'Aadhaar number is not valid',
    );
    expect(identityIssue({ ...identity, aadhaarDocument: null }, onFile)).toBe(
      'Aadhaar document is required',
    );
    expect(identityIssue({ ...identity, pan: '' }, onFile)).toBe('PAN is required');
    expect(identityIssue({ ...identity, pan: 'abc' }, onFile)).toBe('PAN is not valid');
    expect(identityIssue({ ...identity, panDocument: null }, onFile)).toBe(
      'PAN document is required',
    );
    expect(identityIssue({ ...identity, drivingLicenceDocument: null }, onFile)).toBe(
      'Driving licence is required',
    );
    expect(identityIssue({ ...identity, rcDocument: null }, onFile)).toBe('RC is required');
    expect(identityIssue({ ...identity, insuranceDocument: null }, onFile)).toBeNull();
    expect(identityIssue({ ...identity, policeConsent: false }, onFile)).toBe(
      'Police consent is required',
    );
    expect(identityIssue({ ...identity, photos: [] }, onFile)).toBe('Photos are required');
    expect(identityIssue({ ...identity, photos: photos.slice(0, 1) }, onFile)).toBe(
      'Add at least 2 photos',
    );
    expect(identityIssue({ ...identity, photos: [...photos, ...photos, ...photos] }, onFile)).toBe(
      'You can add up to 5 photos',
    );
    expect(identityIssue(identity, { ...onFile, photoCount: 4 })).toBe(
      'You can add up to 5 photos',
    );
    expect(
      identityIssue(
        {
          ...identity,
          aadhaarDocument: null,
          panDocument: null,
          drivingLicenceDocument: null,
          rcDocument: null,
          insuranceDocument: null,
          photos: [],
        },
        {
          aadhaarDocument: true,
          panDocument: true,
          drivingLicenceDocument: true,
          rcDocument: true,
          insuranceDocument: true,
          photoCount: 2,
        },
      ),
    ).toBeNull();
    expect(bankIssue(bank)).toBeNull();
    expect(bankIssue({ ...bank, accountHolder: '' })).toBe('Account holder is required');
    expect(bankIssue({ ...bank, accountHolder: '1' })).toBe('Account holder is not valid');
    expect(bankIssue({ ...bank, accountNumber: '' })).toBe('Account number is required');
    expect(bankIssue({ ...bank, accountNumber: '12' })).toBe('Account number is not valid');
    expect(bankIssue({ ...bank, ifsc: '' })).toBe('IFSC is required');
    expect(bankIssue({ ...bank, ifsc: 'BAD' })).toBe('IFSC is not valid');
    expect(bankIssue({ ...bank, kind: 'upi', upiId: '' })).toBe('UPI ID is required');
    expect(bankIssue({ ...bank, kind: 'upi', upiId: 'nope' })).toBe('UPI ID is not valid');
    expect(bankIssue({ ...bank, kind: 'upi', upiId: 'imran@okhdfc', accepted: false })).toBe(
      'Payout confirmation is required',
    );
  });

  it('resumes the first unfinished step', () => {
    const saved = emptyProfile({
      name: 'Imran Pasha',
      email: 'imran@medmate.in',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      referralCode: 'MMIP421',
      aadhaarNumber: '123456789012',
      panNumber: 'ABCDE1234F',
      policeConsent: true,
      aadhaarDocument: true,
      panDocument: true,
      drivingLicenceDocument: true,
      rcDocument: true,
      insuranceDocument: true,
      photoCount: 2,
      partnerType: 'DELIVERY_PARTNER',
    });
    expect(aboutFrom(saved).emergency).toBe('9845012345');
    expect(identityFrom(saved).pan).toBe('ABCDE1234F');
    expect(bankFrom(saved).kind).toBe('bank');
    expect(resumeStep(emptyProfile(), today)).toBe(0);
    expect(resumeStep(emptyProfile({ partnerType: 'DELIVERY_PARTNER' }), today)).toBe(1);
    expect(
      resumeStep(
        emptyProfile({
          name: 'Imran Pasha',
          email: 'imran@medmate.in',
          dateOfBirth: '1990-01-15',
          emergencyPhone: '+919845012345',
        }),
        today,
      ),
    ).toBe(0);
    expect(
      resumeStep(
        emptyProfile({
          partnerType: 'DELIVERY_PARTNER',
          name: 'Imran Pasha',
          email: 'imran@medmate.in',
          dateOfBirth: '1990-01-15',
          emergencyPhone: '+919845012345',
        }),
        today,
      ),
    ).toBe(2);
    expect(resumeStep(saved, today)).toBe(3);
    expect(resumeStep({ ...saved, partnerType: null }, today)).toBe(0);
    expect(
      bankFrom(emptyProfile({ payoutKind: 'upi', upiId: 'imran@okhdfc', payoutAccepted: true }))
        .upiId,
    ).toBe('imran@okhdfc');
    expect(mergeAbout(about, emptyProfile()).name).toBe('Imran Pasha');
    expect(mergeAbout(about, saved).referral).toBe('MMIP421');
    expect(mergeAbout(about, saved).email).toBe('imran@medmate.in');
    expect(withDocument(identity, 'aadhaar', file).aadhaarDocument).toBe(file);
    expect(withDocument(identity, 'pan', file).panDocument).toBe(file);
    expect(withDocument(identity, 'drivingLicence', file).drivingLicenceDocument).toBe(file);
    expect(withDocument(identity, 'rc', file).rcDocument).toBe(file);
    expect(withDocument(identity, 'insurance', file).insuranceDocument).toBe(file);
    expect(mergeIdentity(identity, emptyProfile()).photos).toBe(photos);
    expect(mergeIdentity(identity, saved).aadhaar).toBe('123456789012');
    expect(mergeIdentity({ ...identity, policeConsent: false }, saved).policeConsent).toBe(true);
    expect(mergeBank(bank, emptyProfile()).accountNumber).toBe('123456789012');
    expect(mergeBank({ ...bank, kind: 'upi', upiId: 'imran@okhdfc' }, emptyProfile()).kind).toBe(
      'upi',
    );
    expect(mergeBank(bank, emptyProfile({ payoutKind: 'upi', upiId: 'saved@upi' })).kind).toBe(
      'upi',
    );
  });
});
