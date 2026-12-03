import { OnboardingScreen } from '../../../onboarding/screens/OnboardingScreen/OnboardingScreen';
import { useAppDispatch } from '../../../../hooks/use-store';
import { useAuthScreen } from '../../hooks/useAuthScreen';
import { challengeReset } from '../../store/auth.slice';
import { LoginScreen } from '../LoginScreen/LoginScreen';
import { OtpScreen } from '../OtpScreen/OtpScreen';

export function AuthFlow() {
  const dispatch = useAppDispatch();
  const screen = useAuthScreen();
  if (screen === 'signedIn') {
    return <OnboardingScreen />;
  }
  if (screen === 'otp') {
    return <OtpScreen onChangeNumber={() => dispatch(challengeReset())} />;
  }
  return <LoginScreen />;
}
