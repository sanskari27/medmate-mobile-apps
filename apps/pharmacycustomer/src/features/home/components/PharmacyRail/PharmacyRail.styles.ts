import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';

const avatarSize = 44;
const cardWidth = 268;

export const usePharmacyRailStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    root: { gap: spacing.md },
    header: { paddingHorizontal: spacing.lg },
    row: {
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
    },
    empty: { paddingHorizontal: spacing.lg },
    card: {
      width: cardWidth,
      gap: spacing.md,
      padding: spacing.lg,
      borderWidth: hairline,
      borderColor: semantic.border,
      borderRadius: radii.xl,
      backgroundColor: semantic.surface,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    avatar: {
      width: avatarSize,
      height: avatarSize,
      borderRadius: radii.card,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: mint[100],
    },
    identityText: {
      flex: 1,
      gap: spacing.xxs,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    name: { flexShrink: 1 },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    chip: {
      borderRadius: radii.xs,
      paddingVertical: spacing.xxs,
      paddingHorizontal: spacing.sm,
      backgroundColor: mint[100],
    },
    divider: {
      alignSelf: 'stretch',
      borderTopWidth: hairline,
      borderStyle: 'dashed',
      borderColor: semantic.border,
    },
    fee: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
  }),
);
