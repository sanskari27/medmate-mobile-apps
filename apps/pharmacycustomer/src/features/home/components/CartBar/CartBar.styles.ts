import { themedStyles } from '@medmate/base-components';
import { elevation, hairline, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const useCartBarStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    wrap: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      backgroundColor: semantic.page,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.sm,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      backgroundColor: semantic.surface,
      ...elevation.medium,
    },
    badge: {
      width: spacing.huge,
      height: spacing.huge,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
      backgroundColor: semantic.tintStrong,
    },
    copy: { flex: 1, gap: spacing.xxs },
    open: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: semantic.anchor,
    },
  }),
);
