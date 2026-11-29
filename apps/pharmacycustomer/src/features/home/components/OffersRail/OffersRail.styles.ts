import { StyleSheet } from 'react-native';
import { brand, gold, hairline, radii, semantic, spacing } from '@medmate/theme';

const cardWidth = 280;
const notchSize = spacing.xl;

export const offersRailStyles = StyleSheet.create({
  root: {
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  title: { flex: 1 },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  row: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  empty: { paddingHorizontal: spacing.lg },
  note: {
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: cardWidth,
    minHeight: spacing.giant + spacing.xxxl,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radii.xxl,
    overflow: 'hidden',
  },
  cardForest: {
    backgroundColor: brand.forest,
  },
  cardGold: {
    backgroundColor: gold[50],
    borderWidth: hairline,
    borderColor: gold[200],
  },
  figure: {
    width: spacing.giant + spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  figureCopy: {
    textAlign: 'center',
  },
  divider: {
    width: hairline,
    alignSelf: 'stretch',
    marginVertical: spacing.md,
  },
  dividerForest: {
    backgroundColor: brand.green700,
  },
  dividerGold: {
    backgroundColor: gold[200],
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xl,
  },
  codePill: {
    alignSelf: 'flex-start',
    borderWidth: hairline,
    borderStyle: 'dashed',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  codePillForest: {
    borderColor: gold[300],
  },
  codePillGold: {
    borderColor: brand.green,
  },
  notch: {
    position: 'absolute',
    right: -notchSize / 2,
    top: '50%',
    marginTop: -notchSize / 2,
    width: notchSize,
    height: notchSize,
    borderRadius: radii.circle,
    backgroundColor: semantic.page,
  },
});
