import { Icon, Text } from '@medmate/base-components';
import { brand, mint, semantic } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { createTrackingApi, type TrackingApi, type TrackingEnd } from '../../api/tracking';
import { loadOrder } from '../../store/cart.thunks';
import type { CustomerOrder } from '../../types/order-detail';
import { money } from '../../utils/cart-detail';
import {
  orderTrackingBack,
  orderTrackingCallRider,
  orderTrackingCancel,
  orderTrackingCopied,
  orderTrackingCopy,
  orderTrackingExpired,
  orderTrackingFootnote,
  orderTrackingGetHelp,
  orderTrackingHelp,
  orderTrackingHome,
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
  orderPlacedQty,
} from '../../utils/copy';
import {
  TRACK_STAGE_LABELS,
  copyOrderNumber,
  stageVisual,
  shownTrackStatus,
  trackingPresentation,
  type TrackStageKey,
} from '../../utils/order-tracking';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';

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
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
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
    if (!token) return undefined;
    let live = true;
    void client
      .snapshot(token, orderId)
      .then((snapshot) => {
        if (!live) return;
        setLiveStatus(snapshot.status);
        setDurationSeconds(snapshot.durationSeconds);
        if (snapshot.latitude != null && snapshot.longitude != null) {
          setRiderPin({ latitude: snapshot.latitude, longitude: snapshot.longitude });
        }
        if (snapshot.status === 'DELIVERED') setEnded('delivered');
        if (snapshot.status === 'CANCELLED') setEnded('cancelled');
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [client, orderId, token]);

  useEffect(() => {
    if (!token || ended === 'delivered' || ended === 'cancelled') return undefined;
    return client.watch(
      token,
      orderId,
      (fix) => {
        setRiderPin({ latitude: fix.latitude, longitude: fix.longitude });
        setDurationSeconds(fix.durationSeconds);
      },
      setEnded,
      setLiveStatus,
    );
  }, [client, ended, orderId, token]);

  const refreshed = useRef<string | null>(null);
  useEffect(() => {
    if (!order || !liveStatus || liveStatus === order.status || refreshed.current === liveStatus)
      return;
    refreshed.current = liveStatus;
    void load(false);
  }, [liveStatus, load, order]);

  const open = (url: string) => {
    void Linking.openURL(url).catch(() => undefined);
  };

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderTrackingRetry}
          onPress={() => void load(true)}
        >
          <Text variant="button" color={brand.green}>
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
      <StatusBar style="dark" />
      <ScrollView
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
                strokeColor={brand.green}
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
                    <Text variant="tag" color={brand.forest}>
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
              <Text variant="footnoteEmphasized" color={brand.green}>
                {orderTrackingHelp}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.grab} />
          <View style={styles.headRow}>
            <View style={styles.headCopy}>
              <Text variant="eyebrow" color={brand.green700}>
                {view.eyebrow}
              </Text>
              <Text variant="orderHeadline" color={brand.forest}>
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
                <Text variant="captionStrong" color={mint[200]}>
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
                    <Icon name="phone" size={16} color={brand.green} />
                    <Text variant="subheadlineEmphasized" color={brand.green}>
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
                    <Icon name="phone" size={16} color={brand.green} />
                    <Text variant="subheadlineEmphasized" color={brand.green}>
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
                <Icon name="scooter" size={20} color={brand.green} />
              </View>
              <View style={styles.cardCopy}>
                <Text variant="subheadlineEmphasized">{view.statusCard.title}</Text>
                <Text variant="caption1" color={semantic.textMuted}>
                  {view.statusCard.body}
                </Text>
                {view.statusCard.accent ? (
                  <Text variant="caption1" color={brand.green700}>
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
                <Text variant="caption1" color={mint[200]}>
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
                <Text variant="tag" color={brand.forest}>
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
                  <Text variant="footnoteEmphasized" color={brand.green}>
                    {orderTrackingStore}
                  </Text>
                </Pressable>
              ) : (
                <Text variant="footnoteEmphasized" color={brand.green}>
                  {orderTrackingStore}
                </Text>
              )}
            </View>
            {view.licence || view.pharmacist ? (
              <>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <View style={styles.tile}>
                    <Icon name="shield" size={18} color={brand.green} />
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
                <Icon name="id" size={18} color={brand.green} />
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
                <Text variant="footnoteEmphasized" color={brand.green}>
                  {copied ? orderTrackingCopied : orderTrackingCopy}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={view.itemsLine}
            accessibilityState={{ expanded }}
            onPress={() => setExpanded((openItems) => !openItems)}
            style={styles.card}
          >
            <View style={styles.thumbs}>
              {order.lines.slice(0, 3).map((line) => (
                <View key={line.productId} style={styles.thumb}>
                  {line.image ? (
                    <Image source={{ uri: line.image }} style={styles.thumbImage} />
                  ) : (
                    <Icon name="pill" size={16} color={brand.green} />
                  )}
                </View>
              ))}
            </View>
            <View style={styles.cardCopy}>
              <Text variant="subheadlineEmphasized">{view.itemsLine}</Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {view.payLine}
              </Text>
            </View>
            <Icon name={expanded ? 'chev-d' : 'chev-r'} size={16} color={semantic.textMuted} />
          </Pressable>
          {expanded ? (
            <View style={styles.lines}>
              {order.lines.map((line) => (
                <View key={line.productId} style={styles.line}>
                  <Text variant="footnote" style={styles.lineCopy}>
                    {line.name}
                  </Text>
                  <Text variant="caption1" color={semantic.textMuted}>
                    {orderPlacedQty(line.qty)}
                  </Text>
                  <Text variant="footnoteEmphasized">{money(line.lineTotal)}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {view.stage === 'cancelled' ? null : (
            <View style={styles.advice}>
              <View style={styles.adviceTitle}>
                <Icon name="shield" size={16} color={brand.green} />
                <Text variant="subheadlineEmphasized">{orderTrackingWhen}</Text>
              </View>
              {ADVICE.map((line) => (
                <View key={line} style={styles.adviceLine}>
                  <Icon name="check" size={16} color={brand.green} />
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
              <Icon name="help" size={18} color={brand.green} />
            </View>
            <View style={styles.cardCopy}>
              <Text variant="subheadlineEmphasized">{orderTrackingWrong}</Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {orderTrackingWrongBody}
              </Text>
            </View>
            <Icon name="chev-r" size={16} color={semantic.textMuted} />
          </Pressable>

          <View style={styles.actions}>
            {view.footer === 'cancel' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingCancel}
                onPress={() => undefined}
                style={[styles.button, styles.buttonOutline]}
              >
                <Text variant="button" color={brand.green}>
                  {orderTrackingCancel}
                </Text>
              </Pressable>
            ) : null}
            {view.footer === 'reorder' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingReorder}
                onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
                style={[styles.button, styles.buttonFill]}
              >
                <Icon name="refill" size={18} color={semantic.textOnBrand} />
                <Text variant="button" color={semantic.textOnBrand}>
                  {orderTrackingReorder}
                </Text>
              </Pressable>
            ) : null}
            {view.footer === 'help' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingNeedHelp}
                onPress={() => navigation.navigate('Help')}
                style={[styles.button, styles.buttonOutline]}
              >
                <Text variant="button" color={brand.green}>
                  {orderTrackingNeedHelp}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingHome}
                onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
                style={[
                  styles.button,
                  view.footer === 'reorder' ? styles.buttonOutline : styles.buttonFill,
                ]}
              >
                <Text
                  variant="button"
                  color={view.footer === 'reorder' ? brand.green : semantic.textOnBrand}
                >
                  {orderTrackingHome}
                </Text>
              </Pressable>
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
    </View>
  );
}
