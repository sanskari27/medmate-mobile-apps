import { Pressable } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { semantic } from '@medmate/theme';

import { styles } from '../../screens/DosageScreen/DosageScreen.styles';

type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

export function ChoiceChip({ label, selected, onPress }: ChoiceChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceOn : styles.choiceOff]}
    >
      {selected ? <Icon name="check" size={16} color={semantic.textOnBrand} /> : null}
      <Text variant="filterLabel" color={selected ? semantic.textOnBrand : semantic.textSecondary}>
        {label}
      </Text>
    </Pressable>
  );
}
