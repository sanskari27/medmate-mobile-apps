import { Button, Dialog, Icon, Text, useTheme, Pressable } from '@medmate/base-components';
import { brand, mint, radii } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import {
  createTrackingApi,
  trackingEnd,
  type TrackingApi,
  type TrackingEnd,
} from '../../api/tracking';
import { DeliveryPinCard } from '../../components/DeliveryPinCard/DeliveryPinCard';
import { ProductPhoto } from '../../components/ProductCard';
import { cancelOrder, loadOrder } from '../../store/cart.thunks';
import type { CustomerOrder } from '../../types/order-detail';
import {
  orderTrackingBack,
  orderTrackingCallRider,
  orderTrackingCancel,
  orderTrackingCancelConfirm,
  orderTrackingCancelPaid,
  orderTrackingCancelTitle,
  orderTrackingCancelUnpaid,
  orderTrackingCopied,
  orderTrackingCopy,
  orderTrackingExpired,
  orderTrackingFootnote,
  orderTrackingGetHelp,
  orderTrackingHelp,
  orderTrackingHome,
  orderTrackingKeep,
  orderTrackingLatePanel,
  orderTrackingLateTitle,
  orderTrackingMinute,
  orderTrackingNeedHelp,
  orderTrackingPartner,
  orderTrackingPickup,
  orderTrackingReorder,
  orderTrackingRetry,
  orderTrackingSeal,
  orderTrackingMatch,
  orderTrackingRefuse,
  orderTrackingStore,
  orderTrackingWhen,
  orderTrackingWrong,
  orderTrackingWrongBody,
} from '../../utils/copy';
import {
  TRACK_STAGE_LABELS,
  copyOrderNumber,
  orderCharged,
  stageVisual,
  shownTrackStatus,
  trackingPresentation,
  type TrackStageKey,
} from '../../utils/order-tracking';
import { isZero, money } from '../../utils/cart-detail';
import { openProductPhotoLabel } from '../../utils/product';
import { mapHeight, sheetOverlap, useTrackingStyles } from './OrderTrackingScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

const ADVICE = [orderTrackingSeal, orderTrackingMatch, orderTrackingRefuse];
const STAGE_KEYS: TrackStageKey[] = ['placed', 'packing', 'way', 'delivered'];

export function OrderTrackingScreen({
  tracking,
  copyText = copyOrderNumber,
  now = Date.now,
}: {
  tracking?: TrackingApi;
  copyText?: (value: string) => Promise<boolean>;
  now?: () => number;
}) {
  const styles = useTrackingStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'OrderTracking'>>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? '');
  const client = useMemo(() => tracking ?? createTrackingApi(configuredApiBaseUrl()), [tracking]);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [riderPin, setRiderPin] = useState<{ latitude: number; longitude: number } | null>(null);
  const [ended, setEnded] = useState<TrackingEnd | null>(null);
  const [copied, setCopied] = useState(false);
  const [pastMap, setPastMap] = useState(false);
  const [asking, setAsking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const orderId = route.params.orderId;

  const load = useCallback(
    async (replace: boolean) => {
      const result = await dispatch(loadOrder(orderId));
      if (loadOrder.fulfilled.match(result)) {
        setOrder(result.payload);
        setError(null);
      } else if (replace) {
        setError(result.payload as string);
        setOrder(null);
      }
      setLoading(false);
    },
    [dispatch, orderId],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    if (!token || ended) return undefined;
    let live = true;
    const stop = client.follow(token, orderId, (snapshot) => {
      if (!live) return;
      setLiveStatus(snapshot.status);
      setDurationSeconds(snapshot.durationSeconds);
      if (snapshot.latitude != null && snapshot.longitude != null) {
        setRiderPin({ latitude: snapshot.latitude, longitude: snapshot.longitude });
      }
      const end = trackingEnd(snapshot.status);
      if (end) setEnded(end);
    });
    return () => {
      live = false;
      stop();
    };
  }, [client, ended, orderId, token]);

  const refreshed = useRef<string | null>(null);
  useEffect(() => {
    if (!order || !liveStatus || liveStatus === order.status || refreshed.current === liveStatus)
      return;
    refreshed.current = liveStatus;
    void load(false);
  }, [liveStatus, load, order]);

  async function cancel() {
    setAsking(false);
    setCancelling(true);
    setRefused(null);
    const result = await dispatch(cancelOrder(orderId));
    setCancelling(false);
    if (cancelOrder.fulfilled.match(result)) {
      setOrder(result.payload);
      return;
    }
    // The pharmacy may have just accepted it, so show the order as it is now.
    setRefused(result.payload as string);
    void load(false);
  }

  const open = (url: string) => {
    void Linking.openURL(url).catch(() => undefined);
  };

  if (loading && order === null) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={semantic.textAccent} />
      </View>
    );
  }

  if (order === null) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text variant="body">{error}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderTrackingRetry}
          onPress={() => void load(true)}
        >
          <Text variant="button" color={semantic.textAccent}>
            {orderTrackingRetry}
          </Text>
        </Pressable>
      </View>
    );
  }

  const status = shownTrackStatus(order.status, liveStatus, ended);
  const view = trackingPresentation(
    { ...order, status },
    { durationSeconds, now: now(), riderPin },
  );

  return (
    <View style={styles.root}>
      {/* The map is light in both schemes. Past it, the clock follows the page. */}
      <StatusBar style={pastMap ? 'auto' : 'dark'} />
      <ScrollView
        testID="tracking-scroll"
        scrollEventThrottle={32}
        onScroll={(event) =>
          setPastMap(event.nativeEvent.contentOffset.y > mapHeight - sheetOverlap - insets.top)
        }
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.mapWrap}>
          <MapView
            style={styles.mapFill}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            region={view.region}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
            toolbarEnabled={false}
            showsCompass={false}
            showsUserLocation={false}
            showsMyLocationButton={false}
            pointerEvents="none"
          >
            {view.route.length > 1 ? (
              <Polyline
                coordinates={view.route}
                strokeColor={semantic.textAccent}
                lineDashPattern={[6, 6]}
              />
            ) : null}
            {view.pins.map((pin) => (
              <Marker key={pin.kind} coordinate={pin}>
                {pin.kind === 'rider' ? (
                  <View style={styles.riderIcon}>
                    <Icon name="scooter" size={18} color={brand.forest} />
                  </View>
                ) : pin.kind === 'home' ? (
                  <View style={[styles.tile, styles.tileHome]}>
                    <Icon name="home" size={18} color={semantic.textOnBrand} />
                  </View>
                ) : (
                  <View style={styles.tile}>
                    <Text variant="tag" color={semantic.textBrand}>
                      {pin.label}
                    </Text>
                  </View>
                )}
              </Marker>
            ))}
          </MapView>
          <View style={[styles.controls, { top: insets.top + 4 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderTrackingBack}
              onPress={() => navigation.goBack()}
              style={styles.iconBtn}
            >
              <Icon name="chev-l" size={18} color={semantic.text} />
            </Pressable>
            <View style={styles.pill}>
              <View
                style={[
                  styles.dot,
                  view.pillTone === 'done' ? styles.dotDone : null,
                  view.pillTone === 'cancelled' ? styles.dotCancelled : null,
                ]}
              />
              <Text variant="footnoteEmphasized">{view.pill}</Text>
            </View>
            <View style={{ flex: 1 }} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderTrackingHelp}
              onPress={() => navigation.navigate('Help')}
              style={[styles.pill, styles.helpPill]}
            >
              <Text variant="footnoteEmphasized" color={semantic.textAccent}>
                {orderTrackingHelp}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.grab} />
          <View style={styles.headRow}>
            <View style={styles.headCopy}>
              <Text variant="eyebrow" color={semantic.textAccentStrong}>
                {view.eyebrow}
              </Text>
              <Text variant="orderHeadline" color={semantic.textBrand}>
                {view.title}
              </Text>
              <Text variant="footnote" color={semantic.textSecondary}>
                {view.body}
              </Text>
            </View>
            {view.minutes != null ? (
              <View
                style={styles.minute}
                accessibilityLabel={`${view.minutes} ${orderTrackingMinute}`}
              >
                <Text variant="title2" color={brand.gold}>
                  {view.minutes}
                </Text>
                <Text variant="captionStrong" color={mint[100]}>
                  {orderTrackingMinute}
                </Text>
              </View>
            ) : null}
          </View>

          {view.stage === 'cancelled' ? null : (
            <View style={styles.stepper}>
              {STAGE_KEYS.map((key, index) => {
                const visual = stageVisual(view.stage, key);
                const next = STAGE_KEYS[index + 1];
                const nextVisual = next ? stageVisual(view.stage, next) : 'upcoming';
                const icon =
                  visual === 'done' ||
                  key === 'placed' ||
                  (key === 'delivered' && visual === 'current')
                    ? 'check'
                    : key === 'packing'
                      ? 'box'
                      : key === 'way'
                        ? 'scooter'
                        : 'home';
                return (
                  <View
                    key={key}
                    style={{ flexDirection: 'row', flex: index === STAGE_KEYS.length - 1 ? 0 : 1 }}
                  >
                    <View style={styles.stage}>
                      <View
                        style={[
                          styles.stageIcon,
                          visual === 'current' ? styles.stageCurrent : null,
                          visual === 'done' ? styles.stageDone : null,
                        ]}
                      >
                        <Icon
                          name={icon}
                          size={14}
                          color={
                            visual === 'done'
                              ? semantic.textOnBrand
                              : visual === 'current'
                                ? brand.forest
                                : semantic.textMuted
                          }
                        />
                      </View>
                      <Text
                        variant="captionStrong"
                        color={visual === 'current' ? semantic.text : semantic.textMuted}
                        style={styles.stageLabel}
                      >
                        {TRACK_STAGE_LABELS[key]}
                      </Text>
                    </View>
                    {next ? (
                      <View style={styles.bar}>
                        <View
                          style={[
                            styles.barLine,
                            nextVisual === 'upcoming' ? null : styles.barDone,
                          ]}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}

          {view.stage === 'way' ? <DeliveryPinCard code={order.deliveryOtp} /> : null}

          {view.late ? (
            <View style={styles.late}>
              <View style={styles.lateTitle}>
                <View style={styles.lateIcon}>
                  <Icon name="clock" size={16} color={semantic.textOnBrand} />
                </View>
                <Text variant="subheadlineEmphasized">{orderTrackingLateTitle}</Text>
              </View>
              <Text variant="caption1" color={semantic.textSecondary}>
                {orderTrackingLatePanel}
              </Text>
              <View style={styles.lateActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={orderTrackingGetHelp}
                  onPress={() => navigation.navigate('Help')}
                  style={styles.chip}
                >
                  <Icon name="help" size={16} color={semantic.textOnBrand} />
                  <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
                    {orderTrackingGetHelp}
                  </Text>
                </Pressable>
                {view.callPharmacy ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={view.callPharmacy.label}
                    onPress={() => open(view.callPharmacy!.url)}
                    style={[styles.chip, styles.chipOutline]}
                  >
                    <Icon name="phone" size={16} color={semantic.textAccent} />
                    <Text variant="subheadlineEmphasized" color={semantic.textAccent}>
                      {view.callPharmacy.label}
                    </Text>
                  </Pressable>
                ) : null}
                {view.callRider ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={orderTrackingCallRider}
                    onPress={() => open(view.callRider!.url)}
                    style={[styles.chip, styles.chipOutline]}
                  >
                    <Icon name="phone" size={16} color={semantic.textAccent} />
                    <Text variant="subheadlineEmphasized" color={semantic.textAccent}>
                      {orderTrackingCallRider}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {view.statusCard ? (
            <View style={styles.card}>
              <View style={styles.cardIcon}>
                <Icon name="scooter" size={20} color={semantic.textAccent} />
              </View>
              <View style={styles.cardCopy}>
                <Text variant="subheadlineEmphasized">{view.statusCard.title}</Text>
                <Text variant="caption1" color={semantic.textMuted}>
                  {view.statusCard.body}
                </Text>
                {view.statusCard.accent ? (
                  <Text variant="caption1" color={semantic.textAccentStrong}>
                    {view.statusCard.accent}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}

          {view.rider ? (
            <View style={styles.riderCard}>
              <View style={styles.riderIcon}>
                <Icon name="scooter" size={20} color={brand.forest} />
              </View>
              <View style={styles.riderCopy}>
                <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
                  {orderTrackingPartner}
                </Text>
                <Text variant="caption1" color={mint[100]}>
                  {view.rider.subtitle}
                </Text>
              </View>
              {view.callRider ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={orderTrackingCallRider}
                  onPress={() => open(view.callRider!.url)}
                  style={styles.riderIcon}
                >
                  <Icon name="phone" size={18} color={brand.forest} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.tile}>
                <Text variant="tag" color={semantic.textBrand}>
                  {view.initials}
                </Text>
              </View>
              <View style={styles.rowCopy}>
                <Text variant="caption1" color={semantic.textMuted}>
                  {orderTrackingPickup}
                </Text>
                <Text variant="subheadlineEmphasized">{view.pharmacyName}</Text>
              </View>
              {view.storeUrl ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={orderTrackingStore}
                  onPress={() => open(view.storeUrl!)}
                >
                  <Text variant="footnoteEmphasized" color={semantic.textAccent}>
                    {orderTrackingStore}
                  </Text>
                </Pressable>
              ) : (
                <Text variant="footnoteEmphasized" color={semantic.textAccent}>
                  {orderTrackingStore}
                </Text>
              )}
            </View>
            {view.licence || view.pharmacist ? (
              <>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <View style={styles.tile}>
                    <Icon name="shield" size={18} color={semantic.textAccent} />
                  </View>
                  <View style={styles.rowCopy}>
                    {view.licence ? <Text variant="footnoteEmphasized">{view.licence}</Text> : null}
                    {view.pharmacist ? (
                      <Text variant="caption1" color={semantic.textMuted}>
                        {view.pharmacist}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </>
            ) : null}
            {view.deliverTo ? (
              <>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <View style={[styles.tile, styles.tileHome]}>
                    <Icon name="home" size={18} color={semantic.textOnBrand} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text variant="footnoteEmphasized">{view.deliverTo}</Text>
                    <Text variant="caption1" color={semantic.textMuted}>
                      {view.address}
                    </Text>
                    {view.receiver ? (
                      <Text variant="caption1" color={semantic.textMuted}>
                        {view.receiver}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </>
            ) : null}
            <View style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.tile}>
                <Icon name="id" size={18} color={semantic.textAccent} />
              </View>
              <View style={styles.rowCopy}>
                <Text variant="caption1" color={semantic.textMuted}>
                  {view.placedLine}
                </Text>
                <Text variant="footnoteEmphasized">{view.shortId}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={copied ? orderTrackingCopied : orderTrackingCopy}
                onPress={() => {
                  void copyText(view.shortId).then((ok) => setCopied(ok));
                }}
              >
                <Text variant="footnoteEmphasized" color={semantic.textAccent}>
                  {copied ? orderTrackingCopied : orderTrackingCopy}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={view.itemsLine}
            onPress={() => navigation.navigate('OrderPlaced', { orderId: order.id })}
            style={styles.card}
          >
            <View style={styles.thumbs}>
              {order.lines.slice(0, 3).map((line) => (
                <Pressable
                  key={line.productId}
                  accessibilityRole="button"
                  accessibilityLabel={openProductPhotoLabel(line.name)}
                  onPress={() => navigation.navigate('Product', { productId: line.productId })}
                >
                  <ProductPhoto image={line.image} radius={radii.md} style={styles.thumb} />
                </Pressable>
              ))}
            </View>
            <View style={styles.cardCopy}>
              <Text variant="subheadlineEmphasized">{view.itemsLine}</Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {view.payLine}
              </Text>
            </View>
            <Icon name="chev-r" size={16} color={semantic.textMuted} />
          </Pressable>

          {view.stage === 'cancelled' ? null : (
            <View style={styles.advice}>
              <View style={styles.adviceTitle}>
                <Icon name="shield" size={16} color={semantic.textAccent} />
                <Text variant="subheadlineEmphasized">{orderTrackingWhen}</Text>
              </View>
              {ADVICE.map((line) => (
                <View key={line} style={styles.adviceLine}>
                  <Icon name="check" size={16} color={semantic.textAccent} />
                  <Text variant="footnote" color={semantic.textSecondary} style={styles.adviceCopy}>
                    {line}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={orderTrackingWrong}
            onPress={() => navigation.navigate('Help')}
            style={styles.card}
          >
            <View style={styles.tile}>
              <Icon name="help" size={18} color={semantic.textAccent} />
            </View>
            <View style={styles.cardCopy}>
              <Text variant="subheadlineEmphasized">{orderTrackingWrong}</Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {orderTrackingWrongBody}
              </Text>
            </View>
            <Icon name="chev-r" size={16} color={semantic.textMuted} />
          </Pressable>

          {refused === null ? null : (
            <Text variant="footnote" color={semantic.danger} accessibilityLiveRegion="polite">
              {refused}
            </Text>
          )}
          <View style={styles.actions}>
            {view.footer === 'cancel' ? (
              <Button
                label={orderTrackingCancel}
                tone="outline"
                size="large"
                style={styles.button}
                disabled={cancelling}
                onPress={() => setAsking(true)}
              />
            ) : null}
            {view.footer === 'reorder' ? (
              <Button
                label={orderTrackingReorder}
                tone="filled"
                size="large"
                icon="refill"
                style={styles.button}
                onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
              />
            ) : null}
            {view.footer === 'help' ? (
              <Button
                label={orderTrackingNeedHelp}
                tone="outline"
                size="large"
                style={styles.button}
                onPress={() => navigation.navigate('Help')}
              />
            ) : (
              <Button
                label={orderTrackingHome}
                tone={view.footer === 'reorder' ? 'outline' : 'filled'}
                size="large"
                style={styles.button}
                onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
              />
            )}
          </View>

          {ended === 'expired' ? (
            <Text variant="caption1" color={semantic.textMuted} style={styles.expired}>
              {orderTrackingExpired}
            </Text>
          ) : null}
          <Text variant="caption1" color={semantic.textMuted} style={styles.footnote}>
            {orderTrackingFootnote}
          </Text>
        </View>
      </ScrollView>
      {pastMap ? (
        <View
          testID="tracking-status-fill"
          pointerEvents="none"
          style={[styles.statusFill, { height: insets.top }]}
        />
      ) : null}
      <Dialog
        visible={asking}
        tone="danger"
        title={orderTrackingCancelTitle}
        message={
          orderCharged(order)
            ? orderTrackingCancelPaid(isZero(order.platformFee) ? null : money(order.platformFee))
            : orderTrackingCancelUnpaid
        }
        confirmLabel={orderTrackingCancelConfirm}
        cancelLabel={orderTrackingKeep}
        onCancel={() => setAsking(false)}
        onConfirm={() => void cancel()}
      />
    </View>
  );
}
