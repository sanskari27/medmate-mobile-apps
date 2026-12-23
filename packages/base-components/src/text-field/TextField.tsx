import { TextInput, View, type TextInputProps } from 'react-native';
import { cn } from '@medmate/theme';

import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
};

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  disabled = false,
  secureTextEntry = false,
  keyboardType,
  autoCapitalize,
}: TextFieldProps) {
  const { semantic, field } = useTheme();
  return (
    <View className="gap-xs">
      <Text variant="caption">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        placeholder={placeholder}
        editable={!disabled}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        onChangeText={disabled ? undefined : onChangeText}
        className={cn('px-md py-sm rounded-lg border', disabled ? 'opacity-40' : 'opacity-100')}
        style={[field, { color: semantic.text }, error ? { borderColor: semantic.danger } : null]}
        placeholderTextColor={semantic.textFaint}
      />
      {error ? (
        <Text variant="caption" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
