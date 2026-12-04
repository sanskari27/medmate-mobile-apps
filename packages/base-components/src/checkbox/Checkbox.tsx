import { Pressable, View } from 'react-native';
import { cn, semantic } from '@medmate/theme';

import { Icon } from '../icon/Icon';
import { pressHandler } from '../press/press';
import { Text } from '../text/Text';

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={pressHandler(disabled, () => onChange(!checked))}
      className="gap-sm flex-row items-start self-stretch"
    >
      <View
        className={cn(
          'h-xxl w-xxl rounded-xs items-center justify-center border',
          checked
            ? 'border-brand-green bg-brand-green'
            : 'border-semantic-borderStrong bg-semantic-surface',
          disabled ? 'opacity-40' : '',
        )}
      >
        {checked ? <Icon name="check" size={16} color={semantic.textOnBrand} /> : null}
      </View>
      <Text className="flex-1">{label}</Text>
    </Pressable>
  );
}
