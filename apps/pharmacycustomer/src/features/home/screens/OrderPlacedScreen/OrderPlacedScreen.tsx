import { Button, Gradient, Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppDispatch } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { DeliveryPinCard } from '../../components/DeliveryPinCard/DeliveryPinCard';
import { loadOrder } from '../../store/cart.thunks';
import type { CustomerOrder } from '../../types/order-detail';
import { money } from '../../utils/cart-detail';
import { orderDetailRoute } from '../../utils/payment-flow';
import { needsOnlinePayment } from '../../utils/payment';
import {
  cartHandlingLabel,
  cartPlatformLabel,
  orderPlacedBack,
  orderPlacedDeliverTo,
  orderPlacedDelivery,
  orderPlacedDetails,
  orderPlacedHelpCentre,
  orderPlacedInstructions,
  orderPlacedItemTotal,
  orderPlacedItemsLine,
  orderPlacedKeepReady,
  orderPlacedLicenceLine,
  orderPlacedNotifyAction,
  orderPlacedNotifyTitle,
  orderPlacedPayment,
  orderPlacedPharmacyOrder,
  orderPlacedQty,
  orderPlacedRefundPolicy,
  orderPlacedRetry,
  orderPlacedRewardEarned,
  orderPlacedShortId,
  orderPlacedSoldBy,
  orderPlacedSplit,
  orderPlacedTrack,
  orderPlacedTrackShort,
  orderPlacedWalletBalance,
} from '../../utils/copy';
import { headerTop } from '../../utils/listing';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import {
  deliveryFeeLabel,
  etaLabel,
  etaSubtitle,
  formatOrderAddress,
  paymentMethodLabel,
  pharmacyInitials,
  placedHeader,
  primaryPharmacy,
  statusBadge,
  timelineSteps,
} from '../../utils/order-placed';
import { sumPayables } from '../../utils/orders';
import { orderPlacedStyles as styles } from './OrderPlacedScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;
type ScreenRoute = RouteProp<DashboardStackParamList, 'OrderPlaced'>;

export function OrderPlacedScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<ScreenRoute>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [related, setRelated] = useState<CustomerOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await dispatch(loadOrder(route.params.orderId));
    if (loadOrder.fulfilled.match(result)) {
      if (needsOnlinePayment(result.payload)) {
        navigation.replace(orderDetailRoute(result.payload.status), {
          orderId: result.payload.id,
        });
        return;
      }
      setOrder(result.payload);
      const others = (result.payload.checkoutOrderIds ?? []).filter(
        (id) => id !== result.payload.id,
      );
      if (others.length === 0) {
        setRelated([]);
      } else {
        const loaded = await Promise.all(others.map((id) => dispatch(loadOrder(id))));
        setRelated(
          loaded.flatMap((item) => (loadOrder.fulfilled.match(item) ? [item.payload] : [])),
        );
      }
    } else {
      setError(result.payload as string);
      setOrder(null);
      setRelated([]);
    }
    setLoading(false);
  }, [dispatch, navigation, route.params.orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && order === null) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={brand.green} />
      </View>
    );
  }

  if (order === null) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text variant="body">{error}</Text>
        <Button label={orderPlacedRetry} onPress={() => void load()} />
      </View>
    );
  }

  const pharmacy = primaryPharmacy(order);
  const pharmacyName = pharmacy?.name ?? 'Pharmacy';
  const arrival = etaLabel(order);
  const arrivalSub = etaSubtitle(order);
  const steps = timelineSteps(order);
  const header = placedHeader(order);
  const itemCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const family = familyOrders(order, related);
  const payable = money(order.payable);
  const paidOnce = family.length > 1 ? money(sumPayables(family)) : payable;

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 88 }]}
        showsVerticalScrollIndicator={false}
      >
        <Gradient
          token="brand"
          style={[
            styles.header,
            { paddingTop: headerTop(insets.top) + 12, backgroundColor: brand.green700 },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={orderPlacedBack}
            onPress={() => navigation.goBack()}
            style={[styles.back, { top: headerTop(insets.top) + 8 }]}
          >
            <Icon name="chev-l" size={18} color={semantic.textOnBrand} />
          </Pressable>
          <View style={styles.check} accessibilityLabel={header.title}>
            <Icon name={header.icon} size={28} color={brand.forest} />
          </View>
          <Text variant="footnoteEmphasized" color={gold[300]}>
            {header.badge}
          </Text>
          <Text variant="title1" color={semantic.textOnBrand} style={styles.amount}>
            {paidOnce}
          </Text>
          <Text variant="footnote" color={semantic.textOnBrand} style={styles.paymentLine}>
            {header.subtitle}
          </Text>
        </Gradient>

        <View style={styles.body}>
          <View style={styles.card}>
            <View style={styles.between}>
              <View style={styles.headerMain}>
                <View style={styles.avatar}>
                  <Text variant="headline" color={semantic.textOnBrand}>
                    {pharmacyInitials(pharmacy?.name ?? null)}
                  </Text>
                </View>
                <View style={styles.headerCopy}>
                  <Text variant="headline" numberOfLines={1}>
                    {`Order ${orderPlacedShortId(order.id)}`}
                  </Text>
                  <Text variant="footnote" color={semantic.textMuted} numberOfLines={1}>
                    {orderPlacedItemsLine(itemCount, pharmacyName)}
                  </Text>
                </View>
              </View>
              <View style={styles.badge}>
                <Text variant="caption1" color={brand.green} numberOfLines={1}>
                  {statusBadge(order)}
                </Text>
              </View>
            </View>

            <View style={styles.thumbs}>
              {order.lines.slice(0, 4).map((line) => (
                <Pressable
                  key={line.productId}
                  accessibilityRole="button"
                  accessibilityLabel={openProductPhotoLabel(line.name)}
                  onPress={() => navigation.navigate('Product', { productId: line.productId })}
                  style={styles.thumb}
                >
                  {line.image ? (
                    <Image source={{ uri: line.image }} style={styles.thumbImage} />
                  ) : (
                    <Icon name="pill" size={18} color={brand.green} />
                  )}
                </Pressable>
              ))}
            </View>

            {header.showEta && arrival ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${orderPlacedTrack} banner`}
                onPress={() => navigation.navigate('OrderTracking', { orderId: order.id })}
                style={styles.eta}
              >
                <View style={styles.etaCopy}>
                  <Text variant="footnoteEmphasized" color={semantic.textOnBrand}>
                    {arrival}
                  </Text>
                  <Text variant="caption1" color={gold[300]}>
                    {arrivalSub}
                  </Text>
                </View>
                <Text variant="footnoteEmphasized" color={gold.ink}>
                  {orderPlacedTrackShort} ›
                </Text>
              </Pressable>
            ) : null}
          </View>

          {family.length > 1 ? (
            <View style={styles.card}>
              <Text variant="eyebrow" color={brand.forest}>
                {orderPlacedSplit(family.length)}
              </Text>
              <View style={styles.splitList}>
                {family.map((item) => {
                  const name = primaryPharmacy(item)?.name ?? 'Pharmacy';
                  const current = item.id === order.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: current }}
                      accessibilityLabel={orderPlacedPharmacyOrder(name)}
                      onPress={() => {
                        if (current) return;
                        navigation.push('OrderPlaced', { orderId: item.id });
                      }}
                      style={[styles.splitRow, current ? styles.splitCurrent : null]}
                    >
                      <View style={styles.splitCopy}>
                        <Text variant="footnoteEmphasized" numberOfLines={1}>
                          {name}
                        </Text>
                        <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
                          {`${statusBadge(item)} · ${orderPlacedShortId(item.id)}`}
                        </Text>
                      </View>
                      <Text variant="footnoteEmphasized">{money(item.payable)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {header.showTimeline ? (
            <View style={styles.card}>
              <Text variant="title3">
                {header.timelineLead}{' '}
                <Text variant="title3" color={brand.green}>
                  {header.timelineAccent}
                </Text>
              </Text>
              <View style={styles.timeline}>
                {steps.map((step) => (
                  <View key={step.key} style={styles.step}>
                    <View
                      style={[
                        styles.stepIcon,
                        step.done
                          ? styles.stepIconDone
                          : step.active
                            ? styles.stepIconActive
                            : null,
                      ]}
                    >
                      <Icon
                        name={step.done ? 'check' : step.icon}
                        size={18}
                        color={step.done ? semantic.textOnBrand : brand.forest}
                      />
                    </View>
                    <View style={styles.stepCopy}>
                      <Text
                        variant={step.active || step.done ? 'footnoteEmphasized' : 'footnote'}
                        color={step.active || step.done ? semantic.text : semantic.textMuted}
                      >
                        {step.title}
                      </Text>
                      <Text variant="caption1" color={semantic.textMuted}>
                        {step.body}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {header.stage === 'way' ? <DeliveryPinCard code={order.deliveryOtp} /> : null}

          <View style={styles.card}>
            <Text variant="title3">{orderPlacedDetails}</Text>
            {order.lines.map((line) => (
              <View key={line.productId} style={styles.line}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={openProductPhotoLabel(line.name)}
                  onPress={() => navigation.navigate('Product', { productId: line.productId })}
                  style={styles.thumb}
                >
                  {line.image ? (
                    <Image source={{ uri: line.image }} style={styles.thumbImage} />
                  ) : (
                    <Icon name="pill" size={18} color={brand.green} />
                  )}
                </Pressable>
                <View style={styles.lineBody}>
                  <View style={styles.row}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={openProductLabel(line.name)}
                      onPress={() => navigation.navigate('Product', { productId: line.productId })}
                      style={{ flex: 1 }}
                    >
                      <Text variant="bodySmallMedium">{line.name}</Text>
                    </Pressable>
                    {line.requiresPrescription ? (
                      <View style={styles.rxMark}>
                        <Text variant="bodySmall" color={semantic.danger}>
                          Rx
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text variant="footnote" color={semantic.textMuted}>
                    {orderPlacedQty(line.qty)}
                  </Text>
                </View>
                <Text variant="bodySmallMedium">{money(line.lineTotal)}</Text>
              </View>
            ))}

            <View style={styles.billRow}>
              <Text variant="footnote" color={semantic.textMuted}>
                {orderPlacedItemTotal}
              </Text>
              <Text variant="footnote">{money(order.merchandise)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text variant="footnote" color={semantic.textMuted}>
                {orderPlacedDelivery}
              </Text>
              <Text variant="footnote">{deliveryFeeLabel(order)}</Text>
            </View>
            {Number(order.handlingFee) > 0 ? (
              <View style={styles.billRow}>
                <Text variant="footnote" color={semantic.textMuted}>
                  {cartHandlingLabel}
                </Text>
                <Text variant="footnote">{money(order.handlingFee)}</Text>
              </View>
            ) : null}
            {Number(order.platformFee) > 0 ? (
              <View style={styles.billRow}>
                <Text variant="footnote" color={semantic.textMuted}>
                  {cartPlatformLabel}
                </Text>
                <Text variant="footnote">{money(order.platformFee)}</Text>
              </View>
            ) : null}
            <View style={[styles.between, { alignItems: 'center' }]}>
              <Text variant="headline">{header.payableLabel}</Text>
              <Text variant="headline">{payable}</Text>
            </View>
            {header.showKeepReady ? (
              <View style={styles.keepReady}>
                <Text variant="footnote">{orderPlacedKeepReady(payable)}</Text>
              </View>
            ) : null}

            {order.address ? (
              <View style={styles.metaBlock}>
                <Text variant="caption1" color={semantic.textMuted}>
                  {orderPlacedDeliverTo}
                </Text>
                <Text variant="footnote">{formatOrderAddress(order.address)}</Text>
              </View>
            ) : null}
            {order.deliveryInstructions ? (
              <View style={styles.metaBlock}>
                <Text variant="caption1" color={semantic.textMuted}>
                  {orderPlacedInstructions}
                </Text>
                <Text variant="footnote">{order.deliveryInstructions}</Text>
              </View>
            ) : null}
            <View style={styles.metaBlock}>
              <Text variant="caption1" color={semantic.textMuted}>
                {orderPlacedSoldBy}
              </Text>
              <Text variant="footnote">{pharmacyName}</Text>
              {pharmacy && (pharmacy.drugLicenceNo || pharmacy.pharmacistName) ? (
                <Text variant="caption1" color={semantic.textMuted}>
                  {orderPlacedLicenceLine(pharmacy.drugLicenceNo, pharmacy.pharmacistName)}
                </Text>
              ) : null}
            </View>
            <View style={styles.metaBlock}>
              <Text variant="caption1" color={semantic.textMuted}>
                {orderPlacedPayment}
              </Text>
              <Text variant="footnote">{paymentMethodLabel(order.paymentMethod)}</Text>
            </View>
          </View>

          {order.reward.earned > 0 ? (
            <View style={styles.reward}>
              <View style={styles.row}>
                <Icon name="gift" size={20} color={brand.forest} />
                <Text variant="headline">{orderPlacedRewardEarned(order.reward.earned)}</Text>
              </View>
              <Text variant="footnote" color={semantic.textSecondary}>
                {orderPlacedWalletBalance(order.reward.walletBalance)}
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text variant="title3">{header.helpTitle}</Text>
            <Text variant="footnote" color={semantic.textSecondary}>
              {header.helpBody}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderPlacedHelpCentre}
              onPress={() => navigation.navigate('Help')}
              style={styles.outlineBtn}
            >
              <Text variant="footnoteEmphasized">{orderPlacedHelpCentre}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderPlacedRefundPolicy}
              onPress={() => navigation.navigate('Legal', { document: 'payments' })}
            >
              <Text
                variant="footnoteEmphasized"
                color={brand.green}
                style={{ textAlign: 'center' }}
              >
                {orderPlacedRefundPolicy}
              </Text>
            </Pressable>
          </View>

          <View style={styles.notify}>
            <View style={[styles.row, { flex: 1 }]}>
              <Icon name="bell" size={18} color={brand.green} />
              <Text variant="footnote" style={{ flex: 1 }}>
                {orderPlacedNotifyTitle}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderPlacedNotifyAction}
              onPress={() => navigation.navigate('Privacy')}
            >
              <Text variant="footnoteEmphasized" color={brand.green}>
                {orderPlacedNotifyAction}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={orderPlacedTrack}
          onPress={() => navigation.navigate('OrderTracking', { orderId: order.id })}
          style={styles.trackLink}
        >
          <Text variant="linkLabel" color={brand.green}>
            {orderPlacedTrack}
          </Text>
        </Pressable>
      </View>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}

function familyOrders(order: CustomerOrder, related: CustomerOrder[]): CustomerOrder[] {
  const ids = order.checkoutOrderIds ?? [];
  if (ids.length < 2) return [order];
  const byId = new Map<string, CustomerOrder>([[order.id, order]]);
  for (const item of related) byId.set(item.id, item);
  const family = ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
  return family.length > 1 ? family : [order];
}
