import { Icon, Text, type IconName } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { riderPageStyles as styles } from './RiderPage.styles';

export type RiderPageProps = {
  title: string;
  subtitle: string;
  cardTitle: string;
  cardBody: string;
  icon: IconName;
  children?: ReactNode;
};

export function RiderPage({
  title,
  subtitle,
  cardTitle,
  cardBody,
  icon,
  children,
}: RiderPageProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} translucent />
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <Text variant="title1" color={semantic.textOnBrand} accessibilityRole="header">
            {title}
          </Text>
          <Text variant="title3" color={semantic.textOnBrand}>
            {subtitle}
          </Text>
        </View>
        <View style={styles.body}>
          {children ?? (
            <View style={styles.card}>
              <View style={styles.mark}>
                <Icon name={icon} size={28} color={brand.forest} />
              </View>
              <Text variant="headline">{cardTitle}</Text>
              <Text variant="footnote" color={semantic.textSecondary}>
                {cardBody}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}
