import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';

export const useNotDeliveringStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    content: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.md,
      padding: spacing.xl,
    },
    mark: {
      width: spacing.giant,
      height: spacing.giant,
      borderRadius: radii.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: mint[100],
    },
    copy: { textAlign: 'center' },
  }),
);
