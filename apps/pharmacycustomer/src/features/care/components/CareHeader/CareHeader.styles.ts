import { StyleSheet } from 'react-native';
import { radii, spacing } from '@medmate/theme';

export const styles = StyleSheet.create({
  zone: {
    paddingBottom: spacing.giant + spacing.sm,
    borderBottomLeftRadius: radii.huge,
    borderBottomRightRadius: radii.huge,
    gap: spacing.xs,
  },
  zoneTall: {
    paddingBottom: spacing.giant + spacing.lg,
  },
  bar: {
    minHeight: spacing.giant + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.xs,
  },
  back: {
    width: spacing.giant,
    height: spacing.giant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
  action: {
    minHeight: spacing.giant,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSpacer: {
    width: spacing.giant,
  },
  copy: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
});
