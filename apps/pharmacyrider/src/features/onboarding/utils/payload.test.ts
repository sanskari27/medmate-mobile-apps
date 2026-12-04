import type { AboutDraft, BankDraft, IdentityDraft } from './draft';
import { stepPayload } from './payload';

const about: AboutDraft = {
  name: ' Imran Pasha ',
  email: ' imran@medmate.in ',
  dob: '15/01/1990',
  emergency: '9845012345',
  referral: ' MMIP421 ',
};
const card = { uri: 'file://card.jpg', name: 'card.jpg', type: 'image/jpeg' };
const identity: IdentityDraft = {
  aadhaar: '1234 5678 9012',
  pan: 'abcde1234f',
  aadhaarDocument: card,
  panDocument: { uri: 'file://pan.png', name: 'pan.png', type: 'image/png' },
  drivingLicenceDocument: card,
  rcDocument: card,
  insuranceDocument: card,
  policeConsent: true,
  photos: [
    {
      file: { uri: 'file://one.jpg', name: 'one.jpg', type: 'image/jpeg' },
      latitude: 12.9,
      longitude: 77.5,
    },
    {
      file: { uri: 'file://two.jpg', name: 'two.jpg', type: 'image/jpeg' },
      latitude: 12.91,
      longitude: 77.51,
    },
  ],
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
  it('builds each step and sends updated numbers and files', () => {
    expect(stepPayload(0, 'DELIVERY_PARTNER', about, identity, bank)).toEqual({
      partnerType: 'DELIVERY_PARTNER',
    });
    expect(stepPayload(0, 'MEDMATE_EMPLOYEE', about, identity, bank)).toEqual({
      partnerType: 'MEDMATE_EMPLOYEE',
    });
    expect(stepPayload(1, 'partner', about, identity, bank)).toEqual({
      name: 'Imran Pasha',
      email: 'imran@medmate.in',
      dateOfBirth: '1990-01-15',
      emergencyPhone: '+919845012345',
      referralCode: 'MMIP421',
    });
    expect(stepPayload(1, 'partner', { ...about, dob: 'bad' }, identity, bank).dateOfBirth).toBe(
      '',
    );

    const withFiles = stepPayload(2, 'partner', about, identity, bank);
    expect(withFiles.aadhaarNumber).toBe('123456789012');
    expect(withFiles.panNumber).toBe('ABCDE1234F');
    expect(withFiles.aadhaarDocument).toBe(card);
    expect(withFiles.drivingLicenceDocument).toBe(card);
    expect(withFiles.rcDocument).toBe(card);
    expect(withFiles.insuranceDocument).toBe(card);
    expect(withFiles.photos).toHaveLength(2);
    expect(withFiles.photos?.[0]?.latitude).toBe(12.9);

    const kept = stepPayload(
      2,
      'partner',
      about,
      {
        ...identity,
        aadhaarDocument: null,
        panDocument: null,
        drivingLicenceDocument: null,
        rcDocument: null,
        insuranceDocument: null,
        photos: [],
      },
      bank,
    );
    expect(kept.aadhaarNumber).toBe('123456789012');
    expect(kept.panNumber).toBe('ABCDE1234F');
    expect(kept.aadhaarDocument).toBeUndefined();
    expect(kept.panDocument).toBeUndefined();
    expect(kept.drivingLicenceDocument).toBeUndefined();
    expect(kept.rcDocument).toBeUndefined();
    expect(kept.insuranceDocument).toBeUndefined();
    expect(kept.photos).toBeUndefined();

    expect(stepPayload(3, 'partner', about, identity, bank)).toEqual({
      payoutKind: 'bank',
      accountHolder: 'Imran',
      accountNumber: '123456789012',
      ifsc: 'HDFC0001234',
      payoutAccepted: true,
    });
    expect(stepPayload(3, 'partner', about, identity, { ...bank, kind: 'upi' })).toEqual({
      payoutKind: 'upi',
      upiId: 'imran@okhdfc',
      payoutAccepted: true,
    });
  });
});
