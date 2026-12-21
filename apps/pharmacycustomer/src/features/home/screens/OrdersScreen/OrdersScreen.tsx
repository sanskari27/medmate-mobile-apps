import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Spinner, Text } from '@medmate/base-components';
import { brand, gold, semantic, spacing } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';

import { useAppDispatch } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { listOrders } from '../../store/cart.thunks';
import type { CustomerOrder, OrderListStats } from '../../types/order-detail';
import { headerTop } from '../../utils/listing';
import { orderDetailRoute } from '../../utils/payment-flow';
import {
  ordersAccountBack,
  ordersHelp,
  ordersLoading,
  ordersRetry,
  ordersSpentLabel,
  ordersStatActive,
  ordersStatOrders,
  ordersStatSpent,
  ordersPaidOnce,
  ordersTabLabel,
  ordersTitle,
  ordersTrust,
} from '../../utils/copy';
import {
  clusterCheckoutOrders,
  emptyOrderStats,
  filterOrdersByTab,
  groupOrdersByMonth,
  ordersEmptyForTab,
  ordersTabCounts,
  tabTitle,
  type OrdersTab,
} from '../../utils/orders';
import { OrderCard } from './OrderCard';
import { ordersStyles as styles } from './OrdersScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

const TABS: OrdersTab[] = ['active', 'delivered', 'cancelled', 'all'];

export function OrdersScreen() {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [stats, setStats] = useState<OrderListStats>(emptyOrderStats);
  const [tab, setTab] = useState<OrdersTab>('active');
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;
    setPhase('loading');
    setError(null);
    void dispatch(listOrders()).then((result) => {
      if (!active) return;
      if (listOrders.fulfilled.match(result)) {
        setOrders(result.payload.orders);
        setStats(result.payload.stats);
        setPhase('ready');
        return;
      }
      setOrders([]);
      setStats(emptyOrderStats);
      setError(result.payload as string);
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

  const counts = useMemo(() => ordersTabCounts(orders), [orders]);
  const visible = useMemo(() => filterOrdersByTab(orders, tab), [orders, tab]);
  const groups = useMemo(() => groupOrdersByMonth(visible), [visible]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { paddingTop: headerTop(insets.top) }]}>
          <View style={styles.bar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ordersAccountBack}
              onPress={() => navigation.goBack()}
              style={styles.back}
            >
              <Icon name="chev-l" size={18} color={semantic.textOnBrand} />
              <Text variant="footnoteEmphasized" color={semantic.textOnBrand}>
                {ordersAccountBack}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ordersHelp}
              onPress={() => navigation.navigate('Help')}
              style={styles.help}
            >
              <Text variant="footnoteEmphasized" color={gold[300]}>
                {ordersHelp}
              </Text>
            </Pressable>
          </View>
          <Text variant="title1" color={semantic.textOnBrand} style={styles.title}>
            {ordersTitle}
          </Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text variant="title3" color={gold[300]}>
                {stats.orders}
              </Text>
              <Text variant="caption1" color={semantic.textOnBrand}>
                {ordersStatOrders}
              </Text>
            </View>
            <View style={styles.statRule} />
            <View style={styles.stat}>
              <Text variant="title3" color={gold[300]}>
                {stats.active}
              </Text>
              <Text variant="caption1" color={semantic.textOnBrand}>
                {ordersStatActive}
              </Text>
            </View>
            <View style={styles.statRule} />
            <View style={styles.stat}>
              <Text variant="title3" color={gold[300]}>
                {ordersSpentLabel(stats.spentOnDelivered)}
              </Text>
              <Text variant="caption1" color={semantic.textOnBrand}>
                {ordersStatSpent}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.tabs}>
            {TABS.map((key) => {
              const selected = tab === key;
              const label = ordersTabLabel(tabTitle(key), counts[key]);
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={label}
                  onPress={() => setTab(key)}
                  style={[styles.tab, selected ? styles.tabActive : null]}
                >
                  <Text
                    variant={selected ? 'footnoteEmphasized' : 'caption1'}
                    color={selected ? semantic.text : semantic.textMuted}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {phase === 'loading' ? <Spinner label={ordersLoading} /> : null}

          {phase === 'failed' ? (
            <View style={styles.failedCard}>
              <Text variant="footnote">{error}</Text>
              <Button label={ordersRetry} tone="gold" onPress={load} />
            </View>
          ) : null}

          {phase === 'ready' && visible.length === 0 ? (
            <View style={styles.center}>
              <Text color={semantic.textMuted}>{ordersEmptyForTab(tab)}</Text>
            </View>
          ) : null}

          {phase === 'ready'
            ? groups.map((group) => (
                <View key={group.key} style={{ gap: spacing.md }}>
                  <Text variant="eyebrow" color={brand.forest} style={styles.month}>
                    {group.label}
                  </Text>
                  {clusterCheckoutOrders(group.orders).map((cluster) => {
                    const cards = cluster.orders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        onTrack={() => navigation.navigate('OrderTracking', { orderId: order.id })}
                        onView={() =>
                          navigation.navigate(orderDetailRoute(order.status), {
                            orderId: order.id,
                          })
                        }
                        onBill={() =>
                          navigation.navigate(orderDetailRoute(order.status), {
                            orderId: order.id,
                          })
                        }
                        onHelp={() => navigation.navigate('Help')}
                        onProduct={(productId) => navigation.navigate('Product', { productId })}
                      />
                    ));
                    if (!cluster.shared || cluster.orders.length < 2) return cards;
                    return (
                      <View key={cluster.key} style={styles.checkout}>
                        <Text variant="caption1" color={brand.forest} style={styles.checkoutLabel}>
                          {ordersPaidOnce(cluster.orders.length)}
                        </Text>
                        {cards}
                      </View>
                    );
                  })}
                </View>
              ))
            : null}

          {phase === 'ready' && orders.length > 0 ? (
            <View style={styles.trust}>
              <Icon name="shield" size={16} color={brand.green} />
              <Text variant="caption1" color={semantic.textMuted} style={styles.trustCopy}>
                {ordersTrust}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}
