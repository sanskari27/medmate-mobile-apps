import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, Text, type IconName, useTheme, Pressable } from '@medmate/base-components';

import { useCartScreenStyles } from './CartScreen.styles';

export type CartSectionProps = {
  title: string;
  icon: IconName;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
};

export function CartSection({ title, icon, action, onAction, children }: CartSectionProps) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const split = title.lastIndexOf(' ') + 1;
  return (
    <View style={styles.stepCard}>
      <View style={styles.stepHead}>
        <View style={styles.stepTitleRow}>
          <View style={styles.sectionIcon}>
            <Icon name={icon} size={16} color={semantic.textBrand} />
          </View>
          <Text variant="headline" accessibilityRole="header" style={styles.sectionTitle}>
            {title.slice(0, split)}
            <Text variant="headline" color={split > 0 ? semantic.textAccent : semantic.text}>
              {title.slice(split)}
            </Text>
          </Text>
        </View>
        {action && onAction ? (
          <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onAction}>
            <Text variant="controlSmall" color={semantic.textAccentStrong}>
              {action}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}
