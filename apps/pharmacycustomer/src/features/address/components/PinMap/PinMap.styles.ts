import { StyleSheet } from 'react-native';
import { themedStyles } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';

export const usePinMapStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    frame: {
      height: 320,
      marginTop: spacing.lg,
      marginHorizontal: spacing.lg,
      borderRadius: radii.xl,
      overflow: 'hidden',
      backgroundColor: semantic.surface,
      borderWidth: 1,
      borderColor: semantic.border,
    },
    map: { flex: 1 },
    pin: {
      position: 'absolute',
      top: '50%',
      left: '50%',
      marginLeft: -12,
      marginTop: -24,
    },
  }),
);
