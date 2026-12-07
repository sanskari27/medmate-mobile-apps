import {
  deliveryOtpIncorrect,
  deliveryOtpLocked,
  deliveryReceiver,
  digitsOnly,
  familyNameMax,
  givenName,
  receiverNameValue,
  receiverReady,
  handoverChecks,
  handoverDoneCount,
  handoverFocus,
  idReady,
  otpAccepted,
  otpRefusal,
  otpRejected,
  rupees,
  type HandoverProgress,
} from './handover';

const open: HandoverProgress = {
  otp: false,
  payment: false,
  receiver: false,
  photoId: false,
  photo: false,
};

describe('hand-over checks', () => {
  it('keeps photo ID on a prescription and skips it otherwise', () => {
    expect(handoverChecks(true, false)).toEqual(['otp', 'receiver', 'photoId', 'photo']);
    expect(handoverChecks(false, false)).toEqual(['otp', 'receiver', 'photo']);
    expect(handoverChecks(true, true)).toEqual(['otp', 'receiver', 'photoId', 'photo', 'payment']);
    expect(handoverChecks(false, true)).toEqual(['otp', 'receiver', 'photo', 'payment']);
  });

  it('counts finished checks and opens the one the rider asked for', () => {
    const checks = handoverChecks(true, false);
    expect(handoverDoneCount(checks, open)).toBe(0);
    expect(handoverDoneCount(checks, { ...open, otp: true, receiver: true })).toBe(2);
    expect(handoverFocus(checks, open, null)).toBe('otp');
    expect(handoverFocus(checks, { ...open, otp: true }, null)).toBe('receiver');
    expect(handoverFocus(checks, { ...open, otp: true }, 'otp')).toBe('otp');
    expect(
      handoverFocus(handoverChecks(false, false), { ...open, photoId: false }, 'photoId'),
    ).toBe('otp');
    const done: HandoverProgress = {
      otp: true,
      payment: true,
      receiver: true,
      photoId: true,
      photo: true,
    };
    expect(handoverFocus(checks, done, null)).toBeNull();
    expect(handoverFocus([], open, null)).toBeNull();
  });

  it('accepts a four-digit delivery code and four matching ID digits', () => {
    expect(digitsOnly('4a8219', 4)).toBe('4821');
    expect(digitsOnly('', 4)).toBe('');
    expect(otpAccepted('0042')).toBe(true);
    expect(otpAccepted('1111')).toBe(true);
    expect(otpAccepted('482')).toBe(false);
    expect(otpAccepted('12a4')).toBe(false);
    expect(otpRefusal(deliveryOtpIncorrect)).toBe(true);
    expect(otpRefusal(deliveryOtpLocked)).toBe(true);
    expect(otpRefusal('Offline')).toBe(false);
    expect(otpRejected('1111', true)).toBe(true);
    expect(otpRejected('1111', false)).toBe(false);
    expect(otpRejected('482', true)).toBe(false);
    expect(idReady('1234', true)).toBe(true);
    expect(idReady('1234', false)).toBe(false);
    expect(idReady('123', true)).toBe(false);
    expect(idReady('12a4', true)).toBe(false);
  });

  it('names the receiver and the amount already paid', () => {
    expect(receiverReady(null, '')).toBe(false);
    expect(receiverReady('customer', '')).toBe(true);
    expect(receiverReady('family', '   ')).toBe(false);
    expect(receiverReady('family', ' Ravi  Kumar ')).toBe(true);
    expect(receiverNameValue('  Ravi   Kumar  ')).toBe('Ravi Kumar');
    expect(receiverNameValue(` ${'A'.repeat(familyNameMax)} `)).toHaveLength(familyNameMax);
    expect(deliveryReceiver('customer', 'Ravi')).toEqual({
      receiver: 'customer',
      receiverName: null,
    });
    expect(deliveryReceiver(null, 'Ravi')).toEqual({
      receiver: 'customer',
      receiverName: null,
    });
    expect(deliveryReceiver('family', '  Ravi   Kumar ')).toEqual({
      receiver: 'family',
      receiverName: 'Ravi Kumar',
    });
    expect(givenName(' Lakshmi R. ', 'Customer')).toBe('Lakshmi');
    expect(givenName('   ', 'Customer')).toBe('Customer');
    expect(rupees('486.00')).toBe('₹486');
    expect(rupees('486.5')).toBe('₹486.50');
    expect(rupees('later')).toBe('₹later');
  });
});
