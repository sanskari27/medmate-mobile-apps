import { themedStyles } from '@medmate/base-components';
import { elevation, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

const tabPillHeight = spacing.giant;

export const useHomeTabBarStyles = themedStyles(({ brand, semantic }) =>
  StyleSheet.create({
    root: { backgroundColor: semantic.page },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
    },
    pill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      height: tabPillHeight,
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
      // Android squares the corners of a view that gets its first background on a later render.
      backgroundColor: semantic.surface,
    },
    faceSelected: {
      backgroundColor: semantic.tintStrong,
    },
    chat: {
      width: tabPillHeight,
      height: tabPillHeight,
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xxs,
      borderRadius: radii.xxxl,
      backgroundColor: brand.forest,
      ...elevation.medium,
    },
  }),
);
