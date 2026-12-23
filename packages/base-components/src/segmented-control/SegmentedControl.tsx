import { Pressable, View } from 'react-native';

import { pressHandler } from '../press/press';
import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export function SegmentedControl({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { neutral, scheme, semantic } = useTheme();
  const raised = scheme === 'dark' ? semantic.borderStrong : semantic.surface;
  return (
    <View className="rounded-pill p-xxs flex-row" style={{ backgroundColor: neutral.surface3 }}>
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={option}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={pressHandler(disabled, () => onChange(option))}
            className="rounded-pill px-md py-sm flex-1 items-center justify-center"
            style={{ backgroundColor: selected ? raised : 'transparent' }}
          >
            <Text className="text-center" color={selected ? semantic.text : semantic.textMuted}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
