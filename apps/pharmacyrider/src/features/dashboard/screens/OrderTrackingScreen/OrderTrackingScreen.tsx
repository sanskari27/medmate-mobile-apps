import { Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { configuredApiBaseUrl } from '../../../../config/env';
import { errorDetail } from '../../../../services/api/problem';
import { readCurrentPin, type CurrentPin } from '../../../../services/location/current-pin';
import { publishActiveRide } from '../../active-ride';
import { createRiderOrdersApi, type RiderOrdersApi } from '../../api/orders.api';
import { offerMapRegion, pharmacyPin } from '../../components/RideOfferSheet/offer-map';
import {
  activeOrderPharmacy,
  orderTrackingArrived,
  orderTrackingBack,
  orderTrackingCall,
  orderTrackingHelp,
  orderTrackingLoading,
  orderTrackingMissing,
  orderTrackingNavigate,
  orderTrackingPacked,
  orderTrackingPharmacist,
  orderTrackingRx,
  sosLabel,
} from '../../utils/copy';
import type { RiderStackParamList } from '../DashboardScreen/DashboardScreen';
import { mapProvider } from '../HomeScreen/OrderSearchMap';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';
import {
  arrivalConfirmed,
  arrivalInset,
  arrivalKnob,
  arrivalOffset,
  arrivalTravel,
  collectLabel,
  deliveryKind,
  mapsDestinationUrl,
  openTripLink,
  parcelLine,
  pharmacistCode,
  pharmacyMark,
  pharmacyTel,
  tripReference,
  tripStepIndex,
  tripStepLabel,
  tripSteps,
  type PharmacyTrip,
  type TripPharmacy,
} from './trip';

export function trackingPressStyle(
  base: StyleProp<ViewStyle>,
  state: { pressed: boolean },
): StyleProp<ViewStyle> {
  return [base, { opacity: state.pressed ? 0.72 : 1 }];
}

export const tripMapTestId = 'trip-map';

type OpenUrl = (url: string) => Promise<unknown>;

export function OrderTrackingScreen({
  token = '',
  orders,
  // Call Linking.openURL as a method. A bare reference drops `this` and throws
  // "Cannot read property '_validateURL' of undefined".
  openUrl = (url: string) => Linking.openURL(url),
}: {
  token?: string;
  orders?: RiderOrdersApi;
  openUrl?: OpenUrl;
}) {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  const route = useRoute<RouteProp<RiderStackParamList, 'OrderTracking'>>();
  const insets = useSafeAreaInsets();
  const api = useMemo(() => orders ?? createRiderOrdersApi(configuredApiBaseUrl()), [orders]);
  const [trip, setTrip] = useState<PharmacyTrip | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const orderId = route.params.orderId;

  useLayoutEffect(() => {
    navigation.setOptions({ gestureEnabled: false, fullScreenGestureEnabled: false });
  }, [navigation]);

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    setTrip(null);
    setError(null);
    void api
      .read(token, orderId)
      .then((next) => {
        if (live) setTrip(next);
      })
      .catch((caught: unknown) => {
        if (live) setError(errorDetail(caught));
      });
    return () => {
      live = false;
    };
  }, [api, orderId, token]);

  const step = tripStepIndex(trip?.status ?? 'RIDER_ASSIGNED');
  const title = tripSteps[step];

  async function open(url: string | null): Promise<void> {
    const problem = await openTripLink(url, openUrl);
    if (problem) setError(problem);
  }

  async function arrive(current: PharmacyTrip): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const next = await api.arrive(token, current.orderId);
      setTrip(next);
      publishActiveRide();
    } catch (caught) {
      setError(errorDetail(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" backgroundColor={semantic.surface} translucent />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderTrackingBack}
          onPress={() => navigation.goBack()}
        >
          {(state) => (
            <View style={trackingPressStyle(styles.round, state)}>
              <Icon name="chev-l" size={20} color={semantic.text} />
            </View>
          )}
        </Pressable>
        <View style={styles.titles}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {trip ? (
            <Text numberOfLines={1} color={semantic.textMuted} style={styles.subtitle}>
              {`${tripReference(trip.orderId)} · ${deliveryKind(trip.deliveryType)}`}
            </Text>
          ) : null}
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={orderTrackingHelp}
            onPress={() => undefined}
          >
            {(state) => (
              <View style={trackingPressStyle(styles.help, state)}>
                <Icon name="help" size={20} color={brand.forest} />
              </View>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={sosLabel}
            onPress={() => undefined}
          >
            {(state) => (
              <View style={trackingPressStyle(styles.sos, state)}>
                <Text color={semantic.textOnBrand} style={styles.sosLabel}>
                  {sosLabel}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
      <View accessibilityLabel={tripStepLabel(step)} style={styles.steps}>
        {tripSteps.map((name, index) => (
          <View key={name} style={[styles.step, index === step ? styles.stepOn : null]} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {!token || error ? (
          <Text color={semantic.danger} style={styles.note}>
            {error ?? orderTrackingMissing}
          </Text>
        ) : null}
        {token && !trip && !error ? (
          <Text color={semantic.textMuted} style={styles.note}>
            {orderTrackingLoading}
          </Text>
        ) : null}
        {trip ? (
          <TripBody
            trip={trip}
            busy={busy}
            onCall={() => {
              void open(pharmacyTel(trip.pharmacy.phone));
            }}
            onNavigate={() => {
              void open(mapsDestinationUrl(trip.pharmacy));
            }}
            onArrive={() => {
              void arrive(trip);
            }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

function TripBody({
  trip,
  busy,
  onCall,
  onNavigate,
  onArrive,
}: {
  trip: PharmacyTrip;
  busy: boolean;
  onCall: () => void;
  onNavigate: () => void;
  onArrive: () => void;
}) {
  const pharmacy = trip.pharmacy;
  const name = pharmacy.name || activeOrderPharmacy;
  const callUrl = pharmacyTel(pharmacy.phone);
  const mapsUrl = mapsDestinationUrl(pharmacy);
  return (
    <View>
      <TripMap pharmacy={pharmacy} />
      <View style={styles.content}>
        <View style={styles.chips}>
          {trip.requiresPrescription ? (
            <View style={[styles.chip, { backgroundColor: semantic.dangerMuted }]}>
              <Icon name="pill" size={12} color={semantic.danger} />
              <Text style={[styles.chipLabel, { color: semantic.danger }]}>{orderTrackingRx}</Text>
            </View>
          ) : null}
          {trip.paymentMethod === 'COD' ? (
            <View style={[styles.chip, { backgroundColor: semantic.savingsFill }]}>
              <Icon name="cash" size={12} color={semantic.savings} />
              <Text style={[styles.chipLabel, { color: semantic.savings }]}>
                {collectLabel(trip.payable)}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.card}>
          <View style={styles.store}>
            <View style={styles.mark}>
              <Text color={semantic.textOnGold} style={styles.markLabel}>
                {pharmacyMark(name)}
              </Text>
            </View>
            <View style={styles.storeCopy}>
              <Text numberOfLines={1} style={styles.storeName}>
                {name}
              </Text>
              {pharmacy.address ? (
                <Text numberOfLines={2} color={semantic.textMuted} style={styles.subtitle}>
                  {pharmacy.address}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.actions}>
            <View style={styles.actionSlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingCall}
                accessibilityState={{ disabled: !callUrl }}
                disabled={!callUrl}
                onPress={onCall}
              >
                {(state) => (
                  <View style={trackingPressStyle([styles.action, styles.call], state)}>
                    <View style={styles.actionIcon}>
                      <Icon name="phone" size={18} color={brand.forest} />
                    </View>
                    <Text numberOfLines={1} color={brand.forest} style={styles.actionLabel}>
                      {orderTrackingCall}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
            <View style={styles.actionSlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingNavigate}
                accessibilityState={{ disabled: !mapsUrl }}
                disabled={!mapsUrl}
                onPress={onNavigate}
              >
                {(state) => (
                  <View style={trackingPressStyle([styles.action, styles.navigate], state)}>
                    <View style={styles.actionIcon}>
                      <NavigateIcon />
                    </View>
                    <Text numberOfLines={1} color={semantic.textOnBrand} style={styles.actionLabel}>
                      {orderTrackingNavigate}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          </View>
          <View style={styles.handoff}>
            <View style={styles.handoffCopy}>
              <Text color={semantic.textMuted} style={styles.handoffLabel}>
                {orderTrackingPharmacist}
              </Text>
              <Text color={brand.forest} style={styles.code}>
                {pharmacistCode(trip.orderId)}
              </Text>
            </View>
            <View style={styles.handoffMeta}>
              <Text color={semantic.textMuted} style={styles.meta}>
                {parcelLine(trip.parcelCount, trip.itemCount)}
              </Text>
              <Text style={styles.packed}>{orderTrackingPacked}</Text>
            </View>
          </View>
        </View>
        {trip.status === 'RIDER_ASSIGNED' ? (
          <ArrivalSlider busy={busy} onArrive={onArrive} />
        ) : null}
      </View>
    </View>
  );
}

const chevronFade = [0.58, 0.75, 0.92] as const;

function ArrivalSlider({ busy, onArrive }: { busy: boolean; onArrive: () => void }) {
  const travel = useRef(0);
  const origin = useRef(0);
  const offset = useRef(0);
  const busyRef = useRef(busy);
  const [shown, setShown] = useState(0);
  busyRef.current = busy;

  function place(pageX: number): void {
    const next = arrivalOffset(pageX, origin.current, travel.current);
    offset.current = next;
    setShown(next);
  }

  function grant(event: GestureResponderEvent): void {
    origin.current = event.nativeEvent.pageX - offset.current;
  }

  function move(event: GestureResponderEvent): void {
    place(event.nativeEvent.pageX);
  }

  function release(): void {
    if (!busyRef.current && arrivalConfirmed(offset.current, travel.current)) onArrive();
    offset.current = 0;
    setShown(0);
  }

  function layout(event: LayoutChangeEvent): void {
    travel.current = arrivalTravel(event.nativeEvent.layout.width);
  }

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={orderTrackingArrived}
      accessibilityState={{ disabled: busy }}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: travel.current ? Math.round((shown / travel.current) * 100) : 0,
      }}
      onLayout={layout}
      onStartShouldSetResponder={() => !busyRef.current}
      onStartShouldSetResponderCapture={() => !busyRef.current}
      onMoveShouldSetResponder={() => !busyRef.current}
      onMoveShouldSetResponderCapture={() => !busyRef.current}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={release}
      onResponderTerminate={release}
      style={[styles.arrived, busy ? styles.arrivedBusy : null]}
    >
      <View
        style={[styles.arrivedLead, { width: arrivalInset + arrivalKnob + shown + spacing.md }]}
      />
      <View pointerEvents="none" style={styles.arrivedLabelRow}>
        <Text color={semantic.textOnBrand} style={styles.arrivedLabel}>
          {orderTrackingArrived}
        </Text>
        <View style={styles.chevrons}>
          {chevronFade.map((opacity) => (
            <Icon
              key={opacity}
              name="chev-r"
              size={16}
              color={semantic.textOnBrand}
              style={[styles.chevron, { opacity }]}
            />
          ))}
        </View>
      </View>
      <View
        pointerEvents="none"
        style={[styles.arrivedIcon, { transform: [{ translateX: shown }] }]}
      >
        <Icon name="chev-r" size={26} color={brand.forest} />
      </View>
    </View>
  );
}

function TripMap({ pharmacy }: { pharmacy: TripPharmacy }) {
  const { latitude, longitude } = pharmacy;
  const pin = pharmacyPin(latitude, longitude);
  const [rider, setRider] = useState<CurrentPin | null>(null);

  useEffect(() => {
    if (latitude == null || longitude == null) return undefined;
    let live = true;
    void readCurrentPin().then((fix) => {
      if (live) setRider(fix);
    });
    return () => {
      live = false;
    };
  }, [latitude, longitude]);

  if (!pin) return <View style={styles.map} />;
  const region = offerMapRegion(rider, pin);
  const label = rider
    ? `${rider.latitude},${rider.longitude} to ${pin.latitude},${pin.longitude}`
    : `${pin.latitude},${pin.longitude}`;
  return (
    <View testID={tripMapTestId} accessibilityLabel={label} style={styles.map}>
      <MapView
        style={styles.mapFill}
        provider={mapProvider(Platform.OS)}
        region={region}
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
        <Marker coordinate={pin} pinColor={brand.gold} />
        {rider ? (
          <>
            <Marker coordinate={rider} pinColor={brand.green} />
            <Polyline coordinates={[rider, pin]} strokeColor={brand.green} strokeWidth={4} />
          </>
        ) : null}
      </MapView>
    </View>
  );
}

function NavigateIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 11 22 2l-9 19-2-8-8-2z"
        stroke={semantic.textOnBrand}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
