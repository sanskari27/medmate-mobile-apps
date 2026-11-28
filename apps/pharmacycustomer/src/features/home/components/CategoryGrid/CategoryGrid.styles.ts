import { StyleSheet } from 'react-native';
import { hairline, radii, sectionGap, semantic, spacing } from '@medmate/theme';

const tile = 76;
const photo = 60;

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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: hairline,
    borderColor: semantic.tintBorder,
    borderRadius: radii.xxl,
  },
  image: {
    width: photo,
    height: photo,
  },
  label: {
    width: tile,
    textAlign: 'center',
  },
});
