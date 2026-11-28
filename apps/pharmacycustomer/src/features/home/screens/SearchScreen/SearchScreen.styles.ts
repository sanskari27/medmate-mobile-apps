import { StyleSheet } from 'react-native';
import { iosType, radii, semantic, spacing } from '@medmate/theme';

const searchHeight = spacing.giant + spacing.sm;

export const searchScreenStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  header: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: spacing.xxxl,
    borderBottomRightRadius: spacing.xxxl,
  },
  bar: {
    minHeight: spacing.xxxl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  back: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    minHeight: searchHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: semantic.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: searchHeight,
    fontSize: iosType.body.fontSize,
    color: semantic.text,
  },
  content: {
    flexGrow: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  result: {
    minHeight: spacing.giant,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: semantic.surface,
  },
});
