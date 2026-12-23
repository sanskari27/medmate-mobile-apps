import type { StyleProp, ViewStyle } from 'react-native';
import { classicTheme, hairline, spacing, type Theme } from '@medmate/theme';

import { Icon, type IconName } from '../icon/Icon';
import { Pressable } from '../motion/Motion';
import { pressHandler } from '../press/press';
import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export type ButtonTone = 'filled' | 'forest' | 'gold' | 'outline' | 'muted' | 'mint';
export type ButtonSize = 'small' | 'large';

function toneFill(tone: ButtonTone, { mint, scheme, semantic }: Theme): ViewStyle {
  if (tone === 'filled') return { backgroundColor: semantic.action };
  // Forest sinks into a dark page, so there the button takes the brighter green.
  if (tone === 'forest') {
    return { backgroundColor: scheme === 'dark' ? semantic.action : semantic.anchor };
  }
  if (tone === 'gold') return { backgroundColor: semantic.savingsFill };
  if (tone === 'mint') return { backgroundColor: mint[100] };
  if (tone === 'muted') return { backgroundColor: semantic.surfaceSunken };
  return {
    backgroundColor: 'transparent',
    borderColor: semantic.textAccent,
    borderWidth: hairline,
  };
}

export function buttonInk(tone: ButtonTone, theme: Theme = classicTheme): string {
  if (tone === 'gold') return theme.button.onGold;
  if (tone === 'outline' || tone === 'mint') return theme.semantic.textAccent;
  if (tone === 'muted') return theme.semantic.textMuted;
  return theme.semantic.textOnBrand;
}

export type ButtonProps = {
  label: string;
  tone?: ButtonTone;
  size?: ButtonSize;
  icon?: IconName | null;
  chevron?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  tone = 'gold',
  size = 'small',
  icon = null,
  chevron = false,
  onPress,
  disabled = false,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const metrics = theme.button[size];
  const ink = buttonInk(disabled ? 'muted' : tone, theme);
  const iconSize = size === 'large' ? 20 : 16;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={pressHandler(disabled, onPress)}
      hitSlop={spacing.xs}
      className="gap-xs flex-row items-center justify-center"
      style={[
        {
          height: metrics.height,
          borderRadius: metrics.radius,
          paddingHorizontal: metrics.paddingHorizontal,
        },
        toneFill(tone, theme),
        disabled ? { backgroundColor: theme.semantic.surfaceSunken } : null,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={iconSize} color={ink} /> : null}
      <Text variant={metrics.text} color={ink}>
        {label}
      </Text>
      {chevron ? <Icon name="chev-r" size={iconSize} color={ink} /> : null}
    </Pressable>
  );
}
