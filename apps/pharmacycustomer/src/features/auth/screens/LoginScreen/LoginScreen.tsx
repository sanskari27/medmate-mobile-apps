import { useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradient, Text, useTheme } from '@medmate/base-components';
import { spacing } from '@medmate/theme';

import identity from '../../../../../identity.json';
import { PromiseStrip } from '../../../../shared/components/PromiseStrip/PromiseStrip';
import { Wordmark } from '../../../../shared/components/Wordmark/Wordmark';
import { MedicineFan } from '../../components/MedicineFan/MedicineFan';
import { LoginForm } from '../../components/LoginForm/LoginForm';
import { useLogin } from '../../hooks/useLogin';
import { loginBody, loginHeading, loginHeadingAccent } from '../../utils/copy';
import { loginScreenStyles as styles } from './LoginScreen.styles';
import { KeyboardLift } from '../../../../shared/components/KeyboardLift/KeyboardLift';

/** Below this height the promises would push the mobile number off the screen. */
const ROOM_FOR_PROMISES = 740;

export function LoginScreen() {
  const { semantic } = useTheme();
  const insets = useSafeAreaInsets();
  const login = useLogin();
  const { height } = useWindowDimensions();

  return (
    <KeyboardLift style={styles.root}>
      <StatusBar style="light" />
      <LoginForm
        phone={login.phone}
        error={login.error}
        busy={login.busy}
        bottomInset={insets.bottom}
        header={
          <Gradient
            token="brand"
            radius={0}
            style={[styles.hero, { paddingTop: insets.top + spacing.md }]}
          >
            <Wordmark name={identity.displayName} size="large" />
            <MedicineFan />
            {height >= ROOM_FOR_PROMISES ? <PromiseStrip /> : null}
          </Gradient>
        }
        onChangePhone={login.changePhone}
        onSubmit={login.submit}
      >
        <View style={styles.intro}>
          <View>
            <Text variant="title1" style={styles.headingLine}>
              {loginHeading}
            </Text>
            <Text variant="title1" color={semantic.textAccent} style={styles.headingLine}>
              {loginHeadingAccent}
            </Text>
          </View>
          <Text variant="subheadline" color={semantic.textMuted}>
            {loginBody}
          </Text>
        </View>
      </LoginForm>
    </KeyboardLift>
  );
}
