import { themedStyles } from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const usePaymentScreenStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
      gap: spacing.md,
    },
    outcome: { flex: 1 },
    outcomeScroll: { flex: 1 },
    outcomeContent: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
      paddingBottom: spacing.lg,
      gap: spacing.lg,
    },
    hero: {
      alignItems: 'center',
      gap: spacing.sm,
      paddingTop: spacing.md,
    },
    mark: {
      width: spacing.xxgiant,
      height: spacing.xxgiant,
      borderRadius: radii.pill,
      backgroundColor: semantic.dangerMuted,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xs,
    },
    heroTitle: { textAlign: 'center' },
    heroBody: { textAlign: 'center' },
    summary: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      padding: spacing.lg,
      gap: spacing.md,
      borderWidth: hairline,
      borderColor: semantic.border,
    },
    summaryTop: {
      alignItems: 'center',
      gap: spacing.xxs,
      paddingBottom: spacing.md,
      borderBottomWidth: hairline,
      borderBottomColor: semantic.border,
    },
    facts: { gap: spacing.md },
    fact: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
    },
    factIcon: {
      width: spacing.huge,
      height: spacing.huge,
      borderRadius: radii.md,
      backgroundColor: semantic.tintStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    factCopy: { flex: 1, gap: spacing.xxs },
    notice: {
      backgroundColor: semantic.surfaceMuted,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.xxs,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      gap: spacing.sm,
      backgroundColor: semantic.page,
    },
    stretch: { alignSelf: 'stretch' },
  }),
);
