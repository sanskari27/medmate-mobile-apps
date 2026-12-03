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
        photos: [{ id: '1' }, 'nope'],
        reviewComment: '  ',
      }),
    ).toMatchObject({
      verificationStatus: 'pending',
      name: ' Imran ',
      dateOfBirth: null,
      payoutKind: 'bank',
      policeConsent: true,
      photoCount: 2,
      reviewComment: null,
    });
    expect(parseProfile({ verificationStatus: 'approved', payoutKind: 'upi', photos: null }).payoutKind).toBe('upi');
    expect(parseProfile({ verificationStatus: 'rejected', payoutKind: 'cash' }).payoutKind).toBeNull();
    expect(() => parseProfile(null)).toThrow('Profile was not accepted');
    expect(() => parseProfile({ verificationStatus: 'other' })).toThrow('Profile was not accepted');
  });
});
