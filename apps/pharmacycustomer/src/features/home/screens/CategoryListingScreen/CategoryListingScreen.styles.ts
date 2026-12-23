import { themedStyles } from '@medmate/base-components';
import { spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const useCategoryListingStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    hero: {
      paddingHorizontal: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    titles: { flex: 1, gap: spacing.xs },
    checkout: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    preview: {
      width: spacing.giant * 2,
      height: spacing.giant * 2,
      padding: spacing.md,
      transform: [{ rotate: '6deg' }],
    },
    content: {
      gap: spacing.md,
      paddingTop: spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xxl,
    },
    filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
    filterScroller: { marginHorizontal: -spacing.lg },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    status: {
      gap: spacing.md,
      paddingVertical: spacing.lg,
      alignItems: 'center',
    },
    note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    noteCopy: { flex: 1 },
    others: { gap: spacing.md, paddingTop: spacing.lg },
    stores: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  }),
);
