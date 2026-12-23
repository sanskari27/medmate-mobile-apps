import { StyleSheet } from 'react-native';
import { brand, spacing } from '@medmate/theme';

export const loginScreenStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.forest },
  hero: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  intro: { gap: spacing.md },
  headingLine: { lineHeight: 32 },
});
