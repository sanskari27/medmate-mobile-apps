import { brand, elevation, fontFamily, radii, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const slideStyles = StyleSheet.create({
  track: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: radii.xxl,
    backgroundColor: brand.green,
  },
  trackBusy: { opacity: 0.72 },
  trackLocked: { backgroundColor: semantic.surfaceSunken },
  lead: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.14)',
    borderRadius: radii.xxl,
  },
  knob: {
    position: 'absolute',
    left: 5,
    top: 5,
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    backgroundColor: semantic.surface,
    ...elevation.low,
  },
  labelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.giant,
    paddingRight: spacing.md,
  },
  label: {
    fontFamily: fontFamily['700'],
    fontSize: 16,
    lineHeight: 20,
  },
  chevrons: { flexDirection: 'row', alignItems: 'center', marginLeft: -spacing.sm },
  chevron: { marginLeft: -spacing.sm },
});
