import { StyleSheet } from 'react-native';
import { hairline, mint, neutral, radii, semantic, spacing } from '@medmate/theme';

export const dobFieldStyles = StyleSheet.create({
  field: { gap: spacing.xs },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: hairline,
    borderColor: neutral.line2,
    backgroundColor: neutral.surface,
  },
  controlError: { borderColor: semantic.danger },
  value: { flex: 1 },
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: semantic.scrim,
    padding: spacing.lg,
  },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.huge,
    backgroundColor: neutral.surface,
  },
  columns: { flexDirection: 'row', height: 220, gap: spacing.sm },
  column: { flex: 1 },
  choice: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  choiceOn: { backgroundColor: mint[100] },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  mark: {
    width: 28,
    height: 28,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mint[100],
  },
  columnTitle: { textAlign: 'center' },
});
