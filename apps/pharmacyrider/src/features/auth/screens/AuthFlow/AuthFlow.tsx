import { StyleSheet, View } from 'react-native';
import { brand } from '@medmate/theme';

import { useAppDispatch } from '../../../../hooks/use-store';
import { useAuthScreen } from '../../hooks/useAuthScreen';
import { challengeReset } from '../../store/auth.slice';
import { LoginScreen } from '../LoginScreen/LoginScreen';
import { OtpScreen } from '../OtpScreen/OtpScreen';

export function AuthFlow() {
  const dispatch = useAppDispatch();
  const screen = useAuthScreen();
  if (screen === 'signedIn') {
    return <View style={styles.signedIn} accessible accessibilityLabel="Signed in" />;
  }
  if (screen === 'otp') {
    return <OtpScreen onChangeNumber={() => dispatch(challengeReset())} />;
  }
  return <LoginScreen />;
}

const styles = StyleSheet.create({
  signedIn: { flex: 1, backgroundColor: brand.forest },
});
