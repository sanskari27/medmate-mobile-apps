import { Icon, Text } from '@medmate/base-components';
import { brand, mint, semantic } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { careBack } from '../../utils/copy';
import { styles } from './CareHeader.styles';
import { KeyboardLift } from '../../../../shared/components/KeyboardLift/KeyboardLift';

export type CareHeaderProps = {
  title: string;
  onBack: () => void;
  actionLabel?: string;
  onAction?: () => void;
  headline?: string;
  accent?: string;
  subtitle?: string;
  tall?: boolean;
  children?: ReactNode;
};

export function CareScreen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardLift style={styles.screen}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      {children}
      {footer}
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </KeyboardLift>
  );
}

export function CareHeader({
  title,
  onBack,
  actionLabel,
  onAction,
  headline,
  accent,
  subtitle,
  tall = false,
  children,
}: CareHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.zone, tall ? styles.zoneTall : null, { paddingTop: insets.top - 20 }]}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={careBack}
          onPress={onBack}
          style={styles.back}
        >
          <Icon name="arrow-left" size={24} color={semantic.textOnBrand} />
        </Pressable>
        <Text
          variant="sectionTitle"
          color={semantic.textOnBrand}
          numberOfLines={1}
          style={styles.title}
        >
          {title}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            style={styles.action}
          >
            <Text variant="filterLabel" color={brand.gold}>
              {actionLabel}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.actionSpacer} />
        )}
      </View>
      {headline ? (
        <View style={styles.copy}>
          <RNText>
            <Text variant="storeTitle" color={semantic.textOnBrand}>
              {headline}
            </Text>
            {accent ? (
              <Text variant="storeTitle" color={brand.gold}>
                {accent}
              </Text>
            ) : null}
          </RNText>
          {subtitle ? (
            <Text variant="caption" color={mint[200]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
