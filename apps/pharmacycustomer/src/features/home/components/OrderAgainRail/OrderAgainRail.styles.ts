import { brand, elevation, hairline, mint, radii, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

const photoSize = spacing.huge + spacing.sm;
const addWidth = spacing.giant + spacing.huge;

export const orderAgainRailStyles = StyleSheet.create({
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
  myOrders: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  card: {
    marginHorizontal: spacing.lg,
    borderRadius: radii.huge,
    backgroundColor: semantic.surface,
    overflow: 'hidden',
    ...elevation.low,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  identity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  photo: {
    width: photoSize,
    height: photoSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    borderWidth: hairline,
    borderColor: mint[200],
    backgroundColor: mint[50],
    overflow: 'hidden',
  },
  photoImage: {
    width: photoSize,
    height: photoSize,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    gap: spacing.xxs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  addSlot: {
    width: addWidth,
    flexGrow: 0,
    flexShrink: 0,
  },
  add: {
    width: '100%',
    height: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: brand.green,
    borderRadius: radii.sm,
    backgroundColor: semantic.surface,
    ...elevation.low,
  },
  divider: {
    height: hairline,
    marginHorizontal: spacing.lg,
    backgroundColor: semantic.border,
  },
  reorder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: hairline,
    borderTopColor: semantic.border,
    backgroundColor: mint[50],
  },
  reorderIcon: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: mint[100],
  },
  reorderCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
});
