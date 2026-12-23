import { themedStyles } from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const useDeliveryPinStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    card: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.md,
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
    value: { color: semantic.textBrand },
  }),
);
