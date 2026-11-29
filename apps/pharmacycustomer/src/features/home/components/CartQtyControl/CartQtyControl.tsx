import { QuantityStepper, Text } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { searchAdd, searchAddLabel } from '../../utils/copy';

export function CartQtyControl({
  name,
  qty,
  disabled = false,
  addStyle,
  onChange,
}: {
  name: string;
  qty: number;
  disabled?: boolean;
  addStyle?: StyleProp<ViewStyle>;
  onChange: (qty: number) => void;
}) {
  if (qty > 0) {
    return (
      <View style={addStyle}>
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
      style={addStyle}
    >
      <Text variant="labelMedium" color={brand.green}>
        {searchAdd}
      </Text>
    </Pressable>
  );
}
