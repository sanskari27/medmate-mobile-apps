import type { AuthState } from '../store/auth.slice';

export type AuthScreen = 'login' | 'otp' | 'signedIn';

export function decideAuthScreen(input: {
  status: AuthState['status'];
  challenge: AuthState['challenge'];
  error: string | null;
  otpHeld: boolean;
}): { screen: AuthScreen; otpHeld: boolean } {
  if (input.status === 'signedIn') return { screen: 'signedIn', otpHeld: false };
  if (input.challenge === 'codeSent' || input.challenge === 'verifying') {
    return { screen: 'otp', otpHeld: true };
  }
  if (input.otpHeld && input.challenge === 'sending') return { screen: 'otp', otpHeld: true };
  if (input.otpHeld && input.error !== null) return { screen: 'otp', otpHeld: true };
  return { screen: 'login', otpHeld: false };
}
