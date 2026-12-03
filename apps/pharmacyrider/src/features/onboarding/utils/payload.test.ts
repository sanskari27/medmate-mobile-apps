import { emptyProfile } from '../types/profile';
import type { AboutDraft, BankDraft, IdentityDraft } from './draft';
import { stepPayload } from './payload';

const about: AboutDraft = { name: ' Imran Pasha ', dob: '15/01/1990', emergency: '9845012345', referral: ' MMIP421 ' };
const identity: IdentityDraft = {
  aadhaar: '1234 5678 9012',
  pan: 'abcde1234f',
  policeConsent: true,
  selfieUri: 'file://selfie.jpg',
};
const bank: BankDraft = {
  kind: 'bank',
  accountHolder: ' Imran ',
  accountNumber: '1234 5678 9012',
  ifsc: 'hdfc0001234',
  upiId: 'imran@okhdfc',
  accepted: true,
};

describe('stepPayload', () => {
  it('builds each step, keeps locked numbers, and falls back when the pin is missing', () => {
    expect(stepPayload(0, about, identity, bank, emptyProfile(), null)).toEqual({
      name: 'Imran Pasha',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      referralCode: 'MMIP421',
    });
    expect(stepPayload(0, { ...about, dob: 'bad' }, identity, bank, emptyProfile(), null).dateOfBirth).toBe('');

    const withSelfie = stepPayload(1, about, identity, bank, emptyProfile(), null);
    expect(withSelfie.aadhaarNumber).toBe('123456789012');
    expect(withSelfie.panNumber).toBe('ABCDE1234F');
    expect(withSelfie.latitude).toBe(0);
    expect(withSelfie.longitude).toBe(0);

    const pinned = stepPayload(1, about, identity, bank, emptyProfile(), { latitude: 12.9, longitude: 77.5 });
    expect(pinned.latitude).toBe(12.9);

    const locked = stepPayload(
      1,
      about,
      { ...identity, selfieUri: null },
      bank,
      emptyProfile({ aadhaarNumber: '123456789012', panNumber: 'ABCDE1234F', photoCount: 1 }),
      null,
    );
    expect(locked.aadhaarNumber).toBeUndefined();
    expect(locked.panNumber).toBeUndefined();
    expect(locked.selfie).toBeUndefined();

    expect(stepPayload(2, about, identity, bank, emptyProfile(), null)).toEqual({
      payoutKind: 'bank',
      accountHolder: 'Imran',
      accountNumber: '123456789012',
      ifsc: 'HDFC0001234',
      payoutAccepted: true,
    });
    expect(stepPayload(2, about, identity, { ...bank, kind: 'upi' }, emptyProfile(), null)).toEqual({
      payoutKind: 'upi',
      upiId: 'imran@okhdfc',
      payoutAccepted: true,
    });
  });
});
