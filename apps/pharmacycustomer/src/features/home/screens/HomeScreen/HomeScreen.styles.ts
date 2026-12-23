import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { sectionGap, spacing } from '@medmate/theme';

export const useHomeScreenStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    body: { flex: 1 },
    content: { flexGrow: 1, paddingBottom: spacing.xxl },
    feed: { flexGrow: 1, paddingTop: spacing.xxl },
    sections: { gap: sectionGap + spacing.xs },
    status: {
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
    },
  }),
);
