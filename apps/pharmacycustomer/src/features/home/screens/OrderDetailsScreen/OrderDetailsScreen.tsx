import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text, useTheme } from '@medmate/base-components';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { AccountFrame } from '../../../profile/components/AccountFrame';
import { orderDetailsStub, orderDetailsTitle, orderPlacedShortId } from '../../utils/copy';

export function OrderDetailsScreen() {
  const { semantic } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'OrderDetails'>>();
  return (
    <AccountFrame title={orderDetailsTitle} onBack={() => navigation.goBack()}>
      <View style={{ gap: 8 }}>
        <Text variant="title3">{orderPlacedShortId(route.params.orderId)}</Text>
        <Text color={semantic.textMuted}>{orderDetailsStub}</Text>
      </View>
    </AccountFrame>
  );
}
