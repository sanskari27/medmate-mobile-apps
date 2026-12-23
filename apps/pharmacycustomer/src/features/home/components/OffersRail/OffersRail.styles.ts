import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';

const cardWidth = 280;
const notchSize = spacing.xl;

export const useOffersRailStyles = themedStyles(({ brand, gold, semantic }) =>
  StyleSheet.create({
    root: { gap: spacing.md },
    header: { paddingHorizontal: spacing.lg },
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
      minHeight: spacing.giant + spacing.xxl,
      flexDirection: 'row',
      alignItems: 'stretch',
      borderRadius: radii.xl,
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
  }),
);
