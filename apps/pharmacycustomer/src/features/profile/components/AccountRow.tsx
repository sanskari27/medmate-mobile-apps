import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, Text, type IconName, useTheme, Pressable } from '@medmate/base-components';

import { useAccountStyles } from './account.styles';

export function AccountRow({
  title,
  subtitle,
  icon,
  onPress,
  danger = false,
}: {
  title: string;
  subtitle?: string;
  icon: IconName;
  onPress?: () => void;
  danger?: boolean;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const color = danger ? semantic.danger : semantic.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={onPress}
      style={styles.accountRow}
    >
      <View style={styles.tile}>
        <Icon name={icon} size={18} color={danger ? semantic.danger : semantic.textAccent} />
      </View>
      <View style={styles.rowCopy}>
        <Text variant="callout" color={color}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" color={semantic.textMuted}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress ? <Icon name="chev-r" size={16} color={semantic.textMuted} /> : null}
    </Pressable>
  );
}

export function AccountGroup({ title, children }: { title: string; children: ReactNode }) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.group}>
      <Text variant="footnote" color={semantic.textMuted}>
        {title}
      </Text>
      <View style={styles.groupCard}>{children}</View>
    </View>
  );
}

export function RowDivider() {
  const styles = useAccountStyles();
  return <View style={styles.divider} />;
}
