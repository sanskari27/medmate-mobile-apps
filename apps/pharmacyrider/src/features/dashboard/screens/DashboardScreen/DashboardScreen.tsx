import { Icon, Text } from '@medmate/base-components';
import { brand, mint, semantic, spacing } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  dashboardBody,
  dashboardGreeting,
  dashboardTitle,
  emptyOrdersBody,
  emptyOrdersTitle,
} from '../../utils/copy';
import { dashboardStyles as styles } from './DashboardScreen.styles';

export type DashboardScreenProps = {
  name?: string | null;
};

export function DashboardScreen({ name = null }: DashboardScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} translucent />
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
      >
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <Text variant="title1" color={semantic.textOnBrand} accessibilityRole="header">
            {dashboardTitle}
          </Text>
          <Text variant="title3" color={semantic.textOnBrand}>
            {dashboardGreeting(name)}
          </Text>
          <Text variant="subheadline" color={mint[200]}>
            {dashboardBody}
          </Text>
        </View>
        <View style={styles.body}>
          <View style={styles.card}>
            <View style={styles.mark}>
              <Icon name="scooter" size={28} color={brand.forest} />
            </View>
            <Text variant="headline">{emptyOrdersTitle}</Text>
            <Text variant="footnote" color={semantic.textSecondary}>
              {emptyOrdersBody}
            </Text>
          </View>
        </View>
      </ScrollView>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}
