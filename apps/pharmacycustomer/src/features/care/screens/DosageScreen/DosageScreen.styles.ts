import { StyleSheet } from 'react-native';
import { iosType, radii, semantic, spacing } from '@medmate/theme';

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  page: { flexGrow: 1, paddingBottom: spacing.xxl },
  status: {
    color: semantic.text,
    fontSize: iosType.body.fontSize,
    padding: spacing.lg,
  },
  statusBlock: { gap: spacing.md, padding: spacing.lg },
  body: { gap: spacing.md, padding: spacing.lg },
  people: { gap: spacing.sm, paddingRight: spacing.lg },
  progress: { alignItems: 'center', gap: spacing.xs },
  caption: { color: semantic.textMuted, fontSize: iosType.caption1.fontSize },
  sentence: { color: semantic.text, fontSize: iosType.headline.fontSize, fontWeight: '700' },
  next: { color: semantic.textSecondary, fontSize: iosType.footnote.fontSize },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  section: { color: semantic.text, fontSize: iosType.subheadline.fontSize, fontWeight: '600' },
  meta: { color: semantic.textMuted, fontSize: iosType.footnote.fontSize },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: spacing.xs, minWidth: spacing.xxxl },
  weekday: { color: semantic.textMuted, fontSize: iosType.caption2.fontSize },
  dayNumber: { color: semantic.text, fontSize: iosType.footnote.fontSize, fontWeight: '700' },
  dose: { gap: spacing.sm, paddingTop: spacing.sm },
  copy: { gap: spacing.xxs },
  disclaimer: { color: semantic.textFaint, fontSize: iosType.caption1.fontSize },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  field: { gap: spacing.sm },
});
