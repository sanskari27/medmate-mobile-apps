import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Spinner, Text } from '@medmate/base-components';
import { semantic } from '@medmate/theme';

import { useAppDispatch } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { AccountFrame } from '../../../profile/components/AccountFrame';
import { accountStyles as styles } from '../../../profile/components/account.styles';
import { listOrders } from '../../store/cart.thunks';
import type { CustomerOrder } from '../../types/order-detail';
import { money } from '../../utils/cart-detail';
import {
  orderPlacedShortId,
  orderPlacedStatusLabel,
  ordersEmpty,
  ordersFailed,
  ordersLoading,
  ordersRetry,
  ordersTitle,
} from '../../utils/copy';

export function OrdersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const dispatch = useAppDispatch();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;
    setPhase('loading');
    setError(null);
    void dispatch(listOrders()).then((result) => {
      if (!active) return;
      if (listOrders.fulfilled.match(result)) {
        setOrders(result.payload);
        setPhase('ready');
        return;
      }
      setOrders([]);
      setError(typeof result.payload === 'string' && result.payload.length > 0 ? result.payload : ordersFailed);
      setPhase('failed');
    });
    return () => {
      active = false;
    };
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      return load();
    }, [load]),
  );

  return (
    <AccountFrame title={ordersTitle} onBack={() => navigation.goBack()}>
      {phase === 'loading' ? <Spinner label={ordersLoading} /> : null}
      {phase === 'failed' ? (
        <View style={styles.card}>
          <Text variant="footnote">{error ?? ordersFailed}</Text>
          <Button label={ordersRetry} tone="gold" onPress={load} />
        </View>
      ) : null}
      {phase === 'ready' && orders.length === 0 ? (
        <Text color={semantic.textMuted}>{ordersEmpty}</Text>
      ) : null}
      {phase === 'ready'
        ? orders.map((order) => (
            <Pressable
              key={order.id}
              accessibilityRole="button"
              accessibilityLabel={`${orderPlacedShortId(order.id)}. ${orderPlacedStatusLabel(order.status)}`}
              onPress={() => navigation.navigate('OrderPlaced', { orderId: order.id })}
              style={styles.card}
            >
              <View style={styles.row}>
                <View style={styles.rowCopy}>
                  <Text variant="subheadlineEmphasized">{orderPlacedShortId(order.id)}</Text>
                  <Text variant="caption1" color={semantic.textMuted}>
                    {orderPlacedStatusLabel(order.status)}
                  </Text>
                </View>
                <Text variant="subheadlineEmphasized">{money(order.payable)}</Text>
              </View>
            </Pressable>
          ))
        : null}
    </AccountFrame>
  );
}
