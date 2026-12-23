import { StyleSheet } from 'react-native';
import { gutter, sectionGap, spacing } from '@medmate/theme';

const columns = 4;

/** Four equal tiles across the page, inside its gutters. */
export function tileWidth(pageWidth: number): number {
  return Math.floor((pageWidth - gutter * 2 - spacing.md * (columns - 1)) / columns);
}

export const categoryGridStyles = StyleSheet.create({
  list: { gap: sectionGap },
  section: {
    gap: spacing.md,
    paddingHorizontal: gutter,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.md,
  },
  cell: { gap: spacing.xs + spacing.xxs },
  well: {
    width: '100%',
    aspectRatio: 1,
    padding: spacing.sm,
  },
  /** Multiply lets the mint show through a photo shot on white. */
  image: { flex: 1, mixBlendMode: 'multiply' },
  label: { textAlign: 'center' },
});
