import {
  Icon,
  Text,
  themedStyles,
  useTheme,
  type IconName,
  Pressable,
} from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

export type ChipProps = {
  label: string;
  /** What a screen reader says, when the label alone is not enough. */
  spoken?: string;
  icon?: IconName;
  /** Leave out for a chip that only opens something. */
  selected?: boolean;
  /** Set on the green header. */
  onBrand?: boolean;
  onPress: () => void;
};

export function Chip({
  label,
  spoken = label,
  icon,
  selected,
  onBrand = false,
  onPress,
}: ChipProps) {
  const styles = useChipStyles();
  const { semantic } = useTheme();
  const ink = onBrand
    ? selected
      ? semantic.textOnGold
      : semantic.textOnBrand
    : selected
      ? semantic.textOnBrand
      : semantic.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={[
        styles.chip,
        onBrand ? styles.glass : styles.plain,
        selected ? (onBrand ? styles.gold : styles.forest) : null,
      ]}
    >
      {icon === undefined ? null : <Icon name={icon} size={16} color={semantic.textAccent} />}
      <Text variant="controlSmall" color={ink}>
        {label}
      </Text>
    </Pressable>
  );
}

const useChipStyles = themedStyles(({ brand, semantic }) =>
  StyleSheet.create({
    chip: {
      height: spacing.xxxl + spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs + spacing.xxs,
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
      borderWidth: hairline,
    },
    plain: { borderColor: semantic.borderStrong, backgroundColor: semantic.surface },
    glass: { borderColor: 'transparent', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
    forest: { borderColor: semantic.anchor, backgroundColor: semantic.anchor },
    gold: { backgroundColor: brand.gold },
  }),
);
