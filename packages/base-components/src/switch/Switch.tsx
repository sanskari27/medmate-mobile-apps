import { Pressable, Switch as NativeSwitch, View } from 'react-native';
import { cn } from '@medmate/theme';

import { pressHandler } from '../press/press';
import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export function Switch({
  label,
  value,
  onValueChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={pressHandler(disabled, () => onValueChange(!value))}
      className={cn('gap-md flex-row items-center justify-between', disabled && 'opacity-50')}
      style={{ minHeight: 44 }}
    >
      <Text style={{ flex: 1 }}>{label}</Text>
      {/* The row takes the press and speaks for the switch, so this part only shows the state. */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <NativeSwitch
          value={value}
          disabled={disabled}
          trackColor={{ false: semantic.textFaint, true: semantic.action }}
          thumbColor={semantic.textOnBrand}
        />
      </View>
    </Pressable>
  );
}
