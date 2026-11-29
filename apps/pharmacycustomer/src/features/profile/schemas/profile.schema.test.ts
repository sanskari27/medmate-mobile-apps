import { parseInterest, parsePrivacy, parseProfile } from './profile.schema';

const profile = {
  displayName: 'Asha',
  email: null,
  birthday: '1992-04-02',
  gender: 'female',
  bloodGroup: 'O+',
  allergies: ['penicillin'],
  allergyNote: null,
  emergencyName: 'Rahul',
  emergencyPhone: '9845012345',
};

describe('profile schema', () => {
  it('reads a profile and an interest id', () => {
    expect(parseProfile(profile)).toEqual(profile);
    expect(parseInterest({ id: 'interest-1' })).toBe('interest-1');
    expect(
      parsePrivacy({
        permissions: {
          location: true,
          notifications: false,
          camera: false,
        },
        consents: { health: true, usage: false, offers: false, payments: true },
      }),
    ).toEqual({
      permissions: {
        location: true,
        notifications: false,
        camera: false,
      },
      consents: { health: true, usage: false, offers: false, payments: true },
    });
  });

  it('rejects a profile or interest the app cannot use', () => {
    expect(() => parseProfile(null)).toThrow('Profile could not be read');
    expect(() => parseProfile({ ...profile, displayName: 1 })).toThrow('Profile could not be read');
    expect(() => parseProfile({ ...profile, email: 1 })).toThrow('Profile could not be read');
    expect(() => parseProfile({ ...profile, gender: 'nope' })).toThrow('Profile could not be read');
    expect(() => parseProfile({ ...profile, bloodGroup: 'C+' })).toThrow(
      'Profile could not be read',
    );
    expect(() => parseProfile({ ...profile, allergies: 'penicillin' })).toThrow(
      'Profile could not be read',
    );
    expect(() => parseProfile({ ...profile, allergies: ['latex'] })).toThrow(
      'Profile could not be read',
    );
    expect(() => parseInterest(null)).toThrow('Profile could not be read');
    expect(() => parseInterest({ id: '' })).toThrow('Profile could not be read');
    expect(() => parseInterest({ id: 1 })).toThrow('Profile could not be read');
    expect(() => parsePrivacy(null)).toThrow('Profile could not be read');
    expect(() => parsePrivacy({ permissions: null, consents: {} })).toThrow(
      'Profile could not be read',
    );
    expect(() =>
      parsePrivacy({
        permissions: {
          location: true,
          notifications: false,
          camera: 'yes',
        },
        consents: { health: true, usage: false, offers: false, payments: true },
      }),
    ).toThrow('Profile could not be read');
  });
});
