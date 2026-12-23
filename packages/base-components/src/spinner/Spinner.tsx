import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '../theme/theme';

export function Spinner({
  size = 'small',
  label = 'Loading',
}: {
  size?: 'small' | 'large';
  label?: string;
}) {
  const { semantic } = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size={size === 'large' ? 'large' : 'small'} color={semantic.textAccent} />
    </View>
  );
}
