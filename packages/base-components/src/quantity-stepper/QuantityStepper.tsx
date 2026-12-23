import { Pressable, View } from 'react-native';
import { cn } from '@medmate/theme';

import { Bump } from '../motion/Motion';
import { pressHandler } from '../press/press';
import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export function stepQuantity(value: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + delta));
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  tone = 'pill',
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  /** `pill` is the freestanding control. `embedded` fills a parent's green frame. */
  tone?: 'pill' | 'embedded';
}) {
  const minusDisabled = disabled || value <= min;
  const plusDisabled = disabled || value >= max;
  const { mint, semantic } = useTheme();
  const embedded = tone === 'embedded';
  const ink = embedded ? semantic.textOnBrand : semantic.textBrand;

  return (
    <View
      className={cn(
        'flex-row items-center',
        embedded
          ? 'w-full flex-1 justify-between self-stretch'
          : 'rounded-pill overflow-hidden border',
        disabled ? 'opacity-40' : null,
      )}
      style={embedded ? null : { backgroundColor: semantic.surface, borderColor: mint[200] }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="-"
        accessibilityState={{ disabled: minusDisabled }}
        disabled={minusDisabled}
        onPress={pressHandler(minusDisabled, () => onChange(stepQuantity(value, -1, min, max)))}
        className={cn(
          'items-center justify-center',
          embedded ? 'px-md h-full' : 'px-md py-sm',
          minusDisabled ? 'opacity-40' : null,
        )}
      >
        <Text variant="callout" color={ink}>
          −
        </Text>
      </Pressable>
      <View className={cn('items-center', embedded ? 'px-xs' : 'px-sm')}>
        <Bump value={value}>
          <Text variant="callout" color={embedded ? ink : semantic.text}>
            {String(value)}
          </Text>
        </Bump>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="+"
        accessibilityState={{ disabled: plusDisabled }}
        disabled={plusDisabled}
        onPress={pressHandler(plusDisabled, () => onChange(stepQuantity(value, 1, min, max)))}
        className={cn(
          'items-center justify-center',
          embedded ? 'px-md h-full' : 'px-md py-sm',
          plusDisabled ? 'opacity-40' : null,
        )}
      >
        <Text variant="callout" color={ink}>
          +
        </Text>
      </Pressable>
    </View>
  );
}
