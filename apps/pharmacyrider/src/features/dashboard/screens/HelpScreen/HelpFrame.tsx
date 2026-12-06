import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';

import { helpBack } from '../../utils/copy';
import { helpStyles as styles } from './HelpScreen.styles';

export function HelpFrame({
  title,
  onBack,
  children,
  header,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
  header?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={[styles.zone, { paddingTop: insets.top }]}>
          <View style={styles.bar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={helpBack}
              onPress={onBack}
              style={styles.back}
            >
              <Icon name="chev-l" size={18} color={semantic.textOnBrand} />
            </Pressable>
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
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </KeyboardAvoidingView>
  );
}
