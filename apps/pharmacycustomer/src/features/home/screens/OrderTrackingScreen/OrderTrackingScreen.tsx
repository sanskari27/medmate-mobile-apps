import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';
import { semantic } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { AccountFrame } from '../../../profile/components/AccountFrame';
import { orderPlacedShortId, orderTrackingStub, orderTrackingTitle } from '../../utils/copy';

export function OrderTrackingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'OrderTracking'>>();
  return (
    <AccountFrame title={orderTrackingTitle} onBack={() => navigation.goBack()}>
      <View style={{ gap: 8 }}>
        <Text variant="title3">{orderPlacedShortId(route.params.orderId)}</Text>
        <Text color={semantic.textMuted}>{orderTrackingStub}</Text>
      </View>
    </AccountFrame>
  );
}
