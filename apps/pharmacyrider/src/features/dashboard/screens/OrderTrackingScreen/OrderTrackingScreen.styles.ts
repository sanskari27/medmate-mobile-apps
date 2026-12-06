import { brand, elevation, radii, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const trackingStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  statusFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: brand.forest,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: brand.forest,
  },
  back: {
    width: spacing.giant,
    height: spacing.giant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
  body: { padding: spacing.lg },
  card: {
    ...elevation.medium,
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: semantic.surface,
  },
});
