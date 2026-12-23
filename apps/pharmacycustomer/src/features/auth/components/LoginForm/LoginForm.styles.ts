import { themedStyles } from '@medmate/base-components';
import { iosType, radii, spacing, fontFamily } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export const useLoginFormStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    form: { flex: 1 },
    scroll: { flex: 1 },
    scrollContent: { flexGrow: 1 },
    body: {
      flexGrow: 1,
      marginTop: -radii.huge,
      gap: spacing.md,
      paddingTop: spacing.xl,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.md,
      borderTopLeftRadius: radii.huge,
      borderTopRightRadius: radii.huge,
      backgroundColor: semantic.surface,
    },
    field: { gap: spacing.xs },
    fieldBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      height: 52,
      paddingHorizontal: spacing.md,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: semantic.borderStrong,
      backgroundColor: semantic.surface,
    },
    fieldBoxValid: { borderColor: semantic.textAccent },
    rule: { width: 1, height: 22, backgroundColor: semantic.borderStrong },
    input: {
      flex: 1,
      fontSize: iosType.body.fontSize,
      lineHeight: iosType.body.lineHeight,
      color: semantic.text,
      fontFamily: fontFamily['500'],
      paddingVertical: 0,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      backgroundColor: semantic.surface,
    },
    submit: { alignSelf: 'stretch' },
  }),
);
