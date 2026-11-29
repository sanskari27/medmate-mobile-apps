import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Text, type IconName } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartSectionProps = {
  title: string;
  icon: IconName;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
};

function titleParts(title: string): { lead: string; accent: string | null } {
  const space = title.indexOf(' ');
  if (space <= 0) return { lead: title, accent: null };
  return { lead: title.slice(0, space), accent: title.slice(space + 1) };
}

export function CartSection({ title, icon, action, onAction, children }: CartSectionProps) {
  const { lead, accent } = titleParts(title);

  return (
    <View style={styles.stepCard}>
      <View style={styles.stepHead}>
        <View style={styles.stepTitleRow}>
          <View style={styles.sectionIcon}>
            <Icon name={icon} size={14} color={brand.forest} />
          </View>
          <Text variant="title3">
            {lead}
            {accent ? (
              <>
                {' '}
                <Text variant="title3" color={brand.green}>
                  {accent}
                </Text>
              </>
            ) : null}
          </Text>
        </View>
        {action && onAction ? (
          <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onAction}>
            <Text variant="callout" color={brand.green}>
              {action}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}
