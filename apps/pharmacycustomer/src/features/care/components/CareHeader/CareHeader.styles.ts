import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { spacing } from '@medmate/theme';

export const useCareHeaderStyles = themedStyles(({ brand, semantic }) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: semantic.page,
    },
    statusFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 2,
      backgroundColor: brand.forest,
    },
    zone: { paddingBottom: spacing.giant + spacing.sm },
    zoneTall: { paddingBottom: spacing.giant + spacing.lg },
    action: {
      minHeight: spacing.giant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copy: {
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
  }),
);
