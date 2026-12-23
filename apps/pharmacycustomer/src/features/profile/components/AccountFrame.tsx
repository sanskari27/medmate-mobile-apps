import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';

import { accountBack } from '../utils/copy';
import { useAccountStyles } from './account.styles';
import { KeyboardLift } from '../../../shared/components/KeyboardLift/KeyboardLift';
import { ScreenHeader } from '../../../shared/components/ScreenHeader/ScreenHeader';

export function AccountFrame({
  title,
  onBack,
  children,
  footer,
  header,
}: {
  title: string;
  onBack?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
}) {
  const styles = useAccountStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardLift style={styles.screen}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <ScreenHeader title={title} backLabel={accountBack} onBack={onBack}>
          {header}
        </ScreenHeader>
        <View style={[styles.body, styles.frameBody]}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>
      ) : null}
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </KeyboardLift>
  );
}
