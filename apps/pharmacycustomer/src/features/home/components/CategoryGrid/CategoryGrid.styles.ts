import { StyleSheet } from 'react-native';
import { hairline, radii, sectionGap, semantic, spacing } from '@medmate/theme';

const tile = 76;

export const categoryGridStyles = StyleSheet.create({
  list: {
    gap: sectionGap,
    paddingTop: spacing.lg,
  },
  section: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: spacing.md,
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    gap: spacing.xs,
  },
  well: {
    width: tile,
    height: tile,
    borderWidth: hairline,
    borderColor: semantic.tintBorder,
    borderRadius: radii.xxl,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  label: {
    width: tile,
    textAlign: 'center',
  },
});
