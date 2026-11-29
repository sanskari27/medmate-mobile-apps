import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';

import { backLabel } from '../../utils/copy';

export function FlowHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={onBack}
        style={styles.back}
      >
        <Icon name="arrow-left" size={24} color={semantic.textOnBrand} />
      </Pressable>
      <Text variant="title2" color={semantic.textOnBrand}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="footnote" color={semantic.textOnBrand}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: brand.forest,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
