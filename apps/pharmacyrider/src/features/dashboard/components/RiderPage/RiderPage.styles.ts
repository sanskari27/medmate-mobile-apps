import { StyleSheet } from 'react-native';
import { brand, elevation, neutral, radii, spacing } from '@medmate/theme';

export const riderPageStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: neutral.page },
  statusFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: brand.forest,
  },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  header: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.giant + spacing.xl,
    borderBottomLeftRadius: radii.huge,
    borderBottomRightRadius: radii.huge,
    backgroundColor: brand.forest,
  },
  body: {
    gap: spacing.lg,
    marginTop: -spacing.xxxl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  card: {
    ...elevation.medium,
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.huge,
    backgroundColor: neutral.surface,
  },
  mark: {
    width: spacing.xxgiant,
    height: spacing.xxgiant,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.gold,
  },
});
