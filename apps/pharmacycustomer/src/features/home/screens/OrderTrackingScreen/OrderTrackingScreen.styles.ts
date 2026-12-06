import { brand, radii, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const trackingStyles = StyleSheet.create({
  stack: { gap: spacing.md },
  map: {
    height: 240,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: semantic.surface,
  },
  mapFill: { flex: 1 },
  pin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -22,
    marginLeft: -22,
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
