import { decideAuthScreen } from './auth-screen';

describe('decideAuthScreen', () => {
  it('opens the code screen while a code is in progress and returns to the number otherwise', () => {
    expect(decideAuthScreen(input({ status: 'signedIn' }))).toEqual({
      screen: 'signedIn',
      otpHeld: false,
    });
    expect(decideAuthScreen(input({ challenge: 'codeSent' }))).toEqual({
      screen: 'otp',
      otpHeld: true,
    });
    expect(decideAuthScreen(input({ challenge: 'verifying' }))).toEqual({
      screen: 'otp',
      otpHeld: true,
    });
    expect(decideAuthScreen(input({ challenge: 'sending', otpHeld: true }))).toEqual({
      screen: 'otp',
      otpHeld: true,
    });
    expect(decideAuthScreen(input({ error: 'Code was not accepted', otpHeld: true }))).toEqual({
      screen: 'otp',
      otpHeld: true,
    });
    expect(decideAuthScreen(input({ challenge: 'sending' }))).toEqual({
      screen: 'login',
      otpHeld: false,
    });
    expect(decideAuthScreen(input({ otpHeld: true }))).toEqual({
      screen: 'login',
      otpHeld: false,
    });
  });
});

function input(
  overrides: Partial<{
    status: 'signedOut' | 'signedIn';
    challenge: 'idle' | 'sending' | 'codeSent' | 'verifying';
    error: string | null;
    otpHeld: boolean;
  }>,
) {
  return {
    status: 'signedOut' as const,
    challenge: 'idle' as const,
    error: null,
    otpHeld: false,
    ...overrides,
  };
}
