import { StyleSheet, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, neutral, radii, spacing } from '@medmate/theme';

import { promises } from '../../constants/onboarding';

export function PromiseStrip() {
  return (
    <View style={styles.row}>
      {promises.map((promise, index) => (
        <View key={promise.title} style={[styles.item, index > 0 ? styles.split : null]}>
          <Icon name={promise.icon} size={22} color={brand.gold} />
          <Text variant="caption1" color={neutral.surface} style={styles.label}>
            {promise.title}
          </Text>
          <Text variant="caption1" color={neutral.surface} style={styles.label}>
            {promise.body}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.xs,
  },
  split: { borderLeftWidth: 1, borderLeftColor: 'rgba(255, 255, 255, 0.12)' },
  label: { textAlign: 'center' },
});
