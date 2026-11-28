import { StyleSheet } from 'react-native';
import { brand, radii, semantic, spacing } from '@medmate/theme';

export const styles = StyleSheet.create({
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
  zone: {
    backgroundColor: brand.forest,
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
