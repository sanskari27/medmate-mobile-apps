import { themedStyles } from '@medmate/base-components';
import { brand, elevation, mint, neutral, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

const cardHeight = spacing.huge * 4;

export const useHomeHeroStyles = themedStyles(({ brand, mint, semantic }) =>
  StyleSheet.create({
    mast: { paddingBottom: spacing.lg },
    fill: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: radii.huge,
      borderBottomRightRadius: radii.huge,
    },
    float: { position: 'absolute', opacity: 0.14 },
    block: {
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
    },
    delivery: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    scooter: {
      width: spacing.xxl,
      height: spacing.xxl,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.circle,
      backgroundColor: brand.gold,
    },
    deliveryTitle: { flexShrink: 1 },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radii.lg,
      backgroundColor: semantic.surface,
      paddingRight: spacing.xs + spacing.xxs,
      ...elevation.low,
    },
    searchField: {
      flex: 1,
      minHeight: spacing.giant,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingLeft: spacing.lg,
    },
    searchCopy: { flex: 1 },
    upload: {
      height: spacing.xxxl + spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      borderRadius: radii.sm,
      backgroundColor: mint[100],
      paddingHorizontal: spacing.md,
    },
    chipScroller: { marginTop: spacing.md },
    chips: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    chip: {
      height: spacing.xxxl + spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
      paddingHorizontal: spacing.lg,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    chipOn: { backgroundColor: brand.gold },
    footer: {
      gap: spacing.md,
      paddingTop: spacing.lg,
    },
    slide: { paddingHorizontal: spacing.lg },
  }),
);

/** Slides look the same in light and dark, like printed cards on the green. */
export const slideStyles = StyleSheet.create({
  banner: {
    height: cardHeight,
    borderRadius: radii.xxxl,
    backgroundColor: mint[100],
  },
  coupon: {
    height: cardHeight,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  couponCode: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: brand.forest,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  source: {
    minHeight: cardHeight,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radii.xxxl,
    backgroundColor: mint[50],
  },
  ring: {
    position: 'absolute',
    width: spacing.huge * 5,
    height: spacing.huge * 5,
    borderRadius: radii.circle,
    borderWidth: spacing.lg,
    borderColor: mint[200],
    right: -spacing.xxxl,
    top: -spacing.xl,
  },
  ringInner: {
    position: 'absolute',
    width: spacing.huge * 3 + spacing.lg,
    height: spacing.huge * 3 + spacing.lg,
    borderRadius: radii.circle,
    borderWidth: spacing.md,
    borderColor: mint[100],
    right: spacing.sm,
    top: spacing.lg,
  },
  sourceCopy: {
    gap: spacing.xs,
    padding: spacing.lg,
    paddingRight: spacing.huge * 3,
  },
  sourceButton: { alignSelf: 'flex-start', marginTop: spacing.sm },
  sourceArt: {
    position: 'absolute',
    right: spacing.xl,
    top: spacing.huge,
    width: spacing.giant + spacing.xxxl,
    height: spacing.giant + spacing.xxxl,
  },
  searchOrb: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.circle,
    backgroundColor: brand.forest,
  },
  tile: {
    position: 'absolute',
    width: spacing.xxxl + spacing.xs,
    height: spacing.xxxl + spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: neutral.surface,
    ...elevation.low,
  },
  tilePill: { top: -spacing.md, left: -spacing.md },
  tilePhone: { right: -spacing.md, bottom: -spacing.md },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: spacing.xs + spacing.xxs,
    height: spacing.xs + spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: neutral.surface,
    opacity: 0.4,
  },
  dotOn: {
    width: spacing.xl,
    opacity: 1,
    backgroundColor: brand.gold,
  },
});
