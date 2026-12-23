import { StyleSheet } from 'react-native';
import { brand, radii, spacing } from '@medmate/theme';

export const loginScreenStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.forest },
  hero: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl + radii.huge,
  },
  intro: { gap: spacing.md },
  headingLine: { lineHeight: 32 },
});
