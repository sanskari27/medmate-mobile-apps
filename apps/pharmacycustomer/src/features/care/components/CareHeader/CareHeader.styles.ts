import { StyleSheet } from 'react-native';
import { iosType, mint, radii, semantic, spacing } from '@medmate/theme';

export const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: spacing.xxxl,
    borderBottomRightRadius: spacing.xxxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: semantic.actionPressed,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: semantic.surface,
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    color: semantic.textOnBrand,
    fontSize: iosType.headline.fontSize,
    lineHeight: iosType.headline.lineHeight,
    fontWeight: '700',
  },
  subtitle: {
    color: mint[100],
    fontSize: iosType.caption1.fontSize,
    lineHeight: iosType.caption1.lineHeight,
  },
});
