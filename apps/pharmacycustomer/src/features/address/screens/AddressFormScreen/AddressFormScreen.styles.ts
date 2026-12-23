import { themedStyles } from '@medmate/base-components';
import { radii, spacing, fontFamily } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const useAddressFormStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    sheet: { flexGrow: 1 },
    form: { flex: 1 },
    content: {
      gap: spacing.lg,
      paddingTop: spacing.lg,
      paddingHorizontal: spacing.lg,
    },
    detect: {
      position: 'absolute',
      right: spacing.md,
      bottom: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      backgroundColor: semantic.surface,
      borderWidth: 1,
      borderColor: semantic.border,
    },
    card: {
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: semantic.border,
      backgroundColor: semantic.surface,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    phoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    prefix: { paddingTop: spacing.xl },
    phone: { flex: 1 },
    note: {
      minHeight: 72,
      padding: spacing.md,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: semantic.border,
      color: semantic.text,
      fontFamily: fontFamily['500'],
      textAlignVertical: 'top',
    },
    count: { textAlign: 'right' },
    error: { textAlign: 'center' },
  }),
);
