import { parseProfile } from './profile.schema';

describe('parseProfile', () => {
  it('reads a profile and rejects an unexpected body', () => {
    expect(
      parseProfile({
        verificationStatus: 'pending',
        name: ' Imran ',
        dateOfBirth: '',
        payoutKind: 'bank',
        policeConsent: true,
        payoutAccepted: false,
        email: 'imran@medmate.in',
        documents: {
          aadhaar: true,
          pan: false,
          drivingLicence: true,
          registrationCertificate: true,
          insurance: true,
        },
        photos: [{ id: '1' }, 'nope'],
        reviewComment: '  ',
      }),
    ).toMatchObject({
      verificationStatus: 'pending',
      name: ' Imran ',
      email: 'imran@medmate.in',
      dateOfBirth: null,
      payoutKind: 'bank',
      policeConsent: true,
      aadhaarDocument: true,
      panDocument: false,
      drivingLicenceDocument: true,
      rcDocument: true,
      insuranceDocument: true,
      photoCount: 2,
      reviewComment: null,
    });
    expect(parseProfile({ verificationStatus: 'incomplete', documents: { rc: true } }).rcDocument).toBe(true);
    expect(parseProfile({ verificationStatus: 'approved', payoutKind: 'upi', photos: null, documents: null }).payoutKind).toBe(
      'upi',
    );
    expect(parseProfile({ verificationStatus: 'rejected', payoutKind: 'cash' }).payoutKind).toBeNull();
    expect(() => parseProfile(null)).toThrow('Profile was not accepted');
    expect(() => parseProfile({ verificationStatus: 'other' })).toThrow('Profile was not accepted');
  });
});
