import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';

import { accountBack } from '../utils/copy';
import { accountStyles as styles } from './account.styles';
import { KeyboardLift } from '../../../shared/components/KeyboardLift/KeyboardLift';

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
  const insets = useSafeAreaInsets();
  return (
    <KeyboardLift style={styles.screen}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={[styles.zone, { paddingTop: insets.top }]}>
          <View style={styles.bar}>
            {onBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={accountBack}
                onPress={onBack}
                style={styles.back}
              >
                <Icon name="chev-l" size={18} color={semantic.textOnBrand} />
              </Pressable>
            ) : (
              <View style={styles.titleSpacer} />
            )}
            <Text
              variant="headline"
              color={semantic.textOnBrand}
              numberOfLines={1}
              style={styles.title}
            >
              {title}
            </Text>
            <View style={styles.titleSpacer} />
          </View>
          {header}
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>
      ) : null}
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </KeyboardLift>
  );
}
