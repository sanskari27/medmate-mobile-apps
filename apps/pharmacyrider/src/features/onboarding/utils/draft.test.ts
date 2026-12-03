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
  nationalFromPhone,
  resumeStep,
  toIsoDate,
  visibleIssue,
  type AboutDraft,
  type BankDraft,
  type IdentityDraft,
} from './draft';

const today = new Date(2026, 11, 4);

const about: AboutDraft = {
  name: 'Imran Pasha',
  dob: '15/01/1990',
  emergency: '9845012345',
  referral: 'MMIP421',
};

const identity: IdentityDraft = {
  aadhaar: '123456789012',
  pan: 'ABCDE1234F',
  policeConsent: true,
  selfieUri: 'file://selfie.jpg',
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
    expect(aboutIssue({ ...about, dob: '' }, today)).toBe('Date of birth is required');
    expect(aboutIssue({ ...about, dob: '31/02/1990' }, today)).toBe('Date of birth is not valid');
    expect(aboutIssue({ ...about, dob: '01/01/1900' }, today)).toBe('Date of birth is not valid');
    expect(aboutIssue({ ...about, dob: '05/12/2008' }, today)).toBe('You must be 18 or older');
    expect(aboutIssue({ ...about, dob: '04/12/2008' }, today)).toBeNull();
    expect(aboutIssue({ ...about, emergency: '' }, today)).toBe('Emergency contact is required');
    expect(aboutIssue({ ...about, emergency: '123' }, today)).toBe('Emergency contact is not valid');
    expect(aboutIssue({ ...about, referral: 'no' }, today)).toBe('Referral code is not valid');
    expect(visibleIssue('Full name is required')).toBeNull();
    expect(visibleIssue('PAN is not valid')).toBe('PAN is not valid');
    expect(visibleIssue(null)).toBeNull();
  });

  it('accepts identity and bank details', () => {
    expect(identityIssue(identity, false)).toBeNull();
    expect(identityIssue({ ...identity, aadhaar: '' }, false)).toBe('Aadhaar number is required');
    expect(identityIssue({ ...identity, aadhaar: '123' }, false)).toBe('Aadhaar number is not valid');
    expect(identityIssue({ ...identity, pan: '' }, false)).toBe('PAN is required');
    expect(identityIssue({ ...identity, pan: 'abc' }, false)).toBe('PAN is not valid');
    expect(identityIssue({ ...identity, policeConsent: false }, false)).toBe('Police consent is required');
    expect(identityIssue({ ...identity, selfieUri: null }, false)).toBe('A selfie is required');
    expect(identityIssue({ ...identity, selfieUri: null }, true)).toBeNull();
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
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      referralCode: 'MMIP421',
      aadhaarNumber: '123456789012',
      panNumber: 'ABCDE1234F',
      policeConsent: true,
      photoCount: 1,
    });
    expect(aboutFrom(saved).emergency).toBe('9845012345');
    expect(identityFrom(saved).pan).toBe('ABCDE1234F');
    expect(bankFrom(saved).kind).toBe('bank');
    expect(resumeStep(emptyProfile(), today)).toBe(0);
    expect(resumeStep(emptyProfile({ name: 'Imran Pasha', dateOfBirth: '1990-01-15', emergencyPhone: '+919845012345' }), today)).toBe(1);
    expect(resumeStep(saved, today)).toBe(2);
    expect(bankFrom(emptyProfile({ payoutKind: 'upi', upiId: 'imran@okhdfc', payoutAccepted: true })).upiId).toBe(
      'imran@okhdfc',
    );
  });
});
