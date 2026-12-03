import { parseOtpMode, parseSession } from './session.schema';

describe('parseOtpMode', () => {
  it('accepts otp and pin', () => {
    expect(parseOtpMode({ mode: 'otp' })).toBe('otp');
    expect(parseOtpMode({ mode: 'pin' })).toBe('pin');
  });

  it('rejects anything else', () => {
    expect(() => parseOtpMode(null)).toThrow('Code could not be sent');
    expect(() => parseOtpMode({ mode: 'email' })).toThrow('Code could not be sent');
    expect(() => parseOtpMode({ mode: 1 })).toThrow('Code could not be sent');
  });
});

const account = {
  id: 'id-1',
  accountType: 'rider',
  phone: '+919876543210',
  email: 'ada@medmate.in',
  displayName: 'Ada',
  pharmacyId: null,
  pharmacyRole: null,
  verificationStatus: null,
  subtypes: ['rider', 2],
  permissions: ['deliveries'],
  pinSetupRequired: true,
  disabled: false,
};

function raw(overrides: Record<string, unknown> = {}, accountOverrides?: Record<string, unknown>) {
  return {
    accessToken: ' access ',
    refreshToken: 'refresh',
    expiresIn: 900,
    account: accountOverrides === undefined ? account : { ...account, ...accountOverrides },
    ...overrides,
  };
}

describe('parseSession', () => {
  it('reads a rider session', () => {
    expect(parseSession(raw())).toMatchObject({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 900,
      account: {
        id: 'id-1',
        email: 'ada@medmate.in',
        displayName: 'Ada',
        subtypes: ['rider'],
        permissions: ['deliveries'],
        pinSetupRequired: true,
        disabled: false,
      },
    });
    expect(
      parseSession(
        raw(
          {},
          {
            email: null,
            displayName: null,
            pharmacyId: 'pharmacy-1',
            pharmacyRole: 'owner',
            verificationStatus: 'approved',
            subtypes: undefined,
            permissions: 'nope',
            pinSetupRequired: false,
            disabled: true,
          },
        ),
      ).account,
    ).toMatchObject({
      email: null,
      displayName: null,
      pharmacyId: 'pharmacy-1',
      pharmacyRole: 'owner',
      verificationStatus: 'approved',
      subtypes: [],
      permissions: [],
      pinSetupRequired: false,
      disabled: true,
    });
    expect(parseSession(raw({}, { email: 1, displayName: 1 })).account.email).toBeNull();
  });

  it('rejects a body that is not a session', () => {
    const broken = [
      1,
      null,
      [],
      raw({ accessToken: 1 }),
      raw({ accessToken: '   ' }),
      raw({ refreshToken: '' }),
      raw({ expiresIn: undefined }),
      raw({ expiresIn: '900' }),
      raw({ expiresIn: Number.POSITIVE_INFINITY }),
      raw({}, { id: '' }),
      raw({}, { accountType: '' }),
      raw({}, { phone: '' }),
      raw({ account: null }),
    ];
    for (const body of broken) {
      expect(() => parseSession(body)).toThrow('Session was not accepted');
    }
  });
});
