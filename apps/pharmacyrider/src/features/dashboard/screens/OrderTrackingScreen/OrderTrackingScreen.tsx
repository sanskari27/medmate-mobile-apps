import { Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  orderTrackingBack,
  orderTrackingId,
  orderTrackingStub,
  orderTrackingTitle,
} from '../../utils/copy';
import type { RiderStackParamList } from '../DashboardScreen/DashboardScreen';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';

export function trackingBackStyle(state: { pressed: boolean }): StyleProp<ViewStyle> {
  return [styles.back, { opacity: state.pressed ? 0.72 : 1 }];
}

export function OrderTrackingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  const route = useRoute<RouteProp<RiderStackParamList, 'OrderTracking'>>();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} translucent />
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderTrackingBack}
          onPress={() => navigation.goBack()}
          style={trackingBackStyle}
        >
          <Icon name="chev-l" size={22} color={semantic.textOnBrand} />
        </Pressable>
        <Text
          variant="headline"
          color={semantic.textOnBrand}
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}
        >
          {orderTrackingTitle}
        </Text>
      </View>
      <View style={styles.body}>
        <View style={styles.card}>
          <Text variant="title3">{orderTrackingId(route.params.orderId)}</Text>
          <Text color={semantic.textSecondary}>{orderTrackingStub}</Text>
        </View>
      </View>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}
