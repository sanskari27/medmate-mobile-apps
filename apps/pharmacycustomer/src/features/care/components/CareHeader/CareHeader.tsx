import { Pressable, Text, View } from 'react-native';
import { Gradient, Icon, type IconName } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import { careBack } from '../../utils/copy';
import { styles } from './CareHeader.styles';

type CareHeaderProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  onBack: () => void;
};

export function CareHeader({ title, subtitle, icon = 'pill', onBack }: CareHeaderProps) {
  return (
    <Gradient token="brand" style={styles.header}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={careBack}
          onPress={onBack}
          style={styles.back}
        >
          <Icon name="arrow-left" size={22} color={semantic.textOnBrand} />
        </Pressable>
        <View style={styles.mark}>
          <Icon name={icon} size={18} color={brand.green} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    </Gradient>
  );
}
