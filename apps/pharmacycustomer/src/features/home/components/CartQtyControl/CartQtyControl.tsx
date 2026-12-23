import { QuantityStepper, Text, themedStyles, useTheme } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { searchAdd, searchAddLabel } from '../../utils/copy';

/** ADD, which turns into a counter in the same frame. */
export function CartQtyControl({
  name,
  qty,
  disabled = false,
  style,
  onChange,
}: {
  name: string;
  qty: number;
  disabled?: boolean;
  /** Where the frame sits and how wide it is. */
  style?: StyleProp<ViewStyle>;
  onChange: (qty: number) => void;
}) {
  const styles = useCartQtyStyles();
  const { semantic } = useTheme();
  if (qty > 0) {
    return (
      <View style={[styles.frame, styles.counting, style]}>
        <QuantityStepper
          value={qty}
          min={0}
          max={99}
          disabled={disabled}
          tone="embedded"
          onChange={onChange}
        />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={searchAddLabel(name)}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onChange(1)}
      style={[styles.frame, style]}
    >
      <Text variant="controlSmall" color={semantic.textAccent}>
        {searchAdd}
      </Text>
    </Pressable>
  );
}

const useCartQtyStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    frame: {
      height: spacing.xxxl,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: semantic.textAccent,
      borderRadius: radii.sm,
      backgroundColor: semantic.surface,
    },
    counting: { borderColor: semantic.action, backgroundColor: semantic.action },
  }),
);
