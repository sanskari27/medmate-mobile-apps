import { StyleSheet } from 'react-native';
import { elevation, radii, semantic, spacing } from '@medmate/theme';

export const riderTabBarStyles = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: semantic.page,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: spacing.giant,
    gap: spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: semantic.surface,
    padding: spacing.xs,
    ...elevation.medium,
  },
  slot: {
    flex: 1,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
  },
  faceSelected: {
    backgroundColor: semantic.tintStrong,
  },
});
