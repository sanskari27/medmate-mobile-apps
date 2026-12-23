import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';

export const useAddressListStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    title: { paddingHorizontal: spacing.lg },
    content: {
      gap: spacing.lg,
      padding: spacing.lg,
    },
    locationCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: radii.xl,
      backgroundColor: semantic.surface,
      borderWidth: 1,
      borderColor: semantic.border,
    },
    pinTile: {
      width: 40,
      height: 40,
      borderRadius: radii.lg,
      backgroundColor: mint[100],
      alignItems: 'center',
      justifyContent: 'center',
    },
    locationCopy: { flex: 1, gap: spacing.xxs },
    detect: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
    section: { gap: spacing.md },
    card: {
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radii.xl,
      backgroundColor: semantic.surface,
      borderWidth: 1.5,
      borderColor: semantic.border,
    },
    cardOn: { borderColor: semantic.textAccent },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    cardIcon: {
      width: 36,
      height: 36,
      borderRadius: radii.lg,
      backgroundColor: semantic.tint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardCopy: { flex: 1, gap: spacing.xxs },
    cardTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
    badge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderRadius: radii.pill,
      backgroundColor: mint[100],
    },
    add: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
      borderRadius: radii.xl,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: semantic.borderStrong,
      backgroundColor: semantic.surface,
    },
    error: { textAlign: 'center' },
  }),
);
