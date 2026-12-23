import { Text, themedStyles, useTheme } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';
import { StyleSheet, View } from 'react-native';

import { searchRxMark } from '../../utils/copy';

/** Marks a medicine that needs a prescription. */
export function RxTag() {
  const styles = useRxTagStyles();
  const { status } = useTheme();
  return (
    <View style={styles.tag}>
      <Text variant="tag" color={status.red}>
        {searchRxMark}
      </Text>
    </View>
  );
}

const useRxTagStyles = themedStyles(({ status }) =>
  StyleSheet.create({
    tag: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderRadius: radii.xs,
      backgroundColor: status.redBg,
    },
  }),
);
