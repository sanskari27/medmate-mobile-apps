import { brand, elevation, hairline, mint, radii, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const deliveryPinStyles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surface,
    borderRadius: radii.xl,
    borderWidth: hairline,
    borderColor: mint[200],
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.low,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: {
    width: spacing.giant,
    height: spacing.giant,
    borderRadius: radii.pill,
    backgroundColor: mint[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: spacing.xxs },
  digits: { flexDirection: 'row', gap: spacing.sm },
  digit: {
    flex: 1,
    height: spacing.giant,
    borderRadius: radii.lg,
    backgroundColor: mint[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { color: brand.forest },
});
