import { Icon, Text } from '@medmate/base-components';
import { brand, elevation, fontFamily, gold, mint, radii, semantic, spacing } from '@medmate/theme';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { configuredApiBaseUrl } from '../../../../config/env';
import { publishActiveRide } from '../../active-ride';
import { errorDetail } from '../../../../services/api/problem';
import {
  createRideOfferApi,
  type RideOffer,
  type RideOfferApi,
} from '../../../../services/ride-offer/api';
import {
  currentRideOffer,
  passRideOffer,
  publishRideOffer,
  subscribeRideOffer,
} from '../../../../services/ride-offer/state';
import {
  dismissOfferOverlay,
  presentOfferOverlay,
  setOfferOverlayBusy,
  subscribeOfferOverlay,
  watchOfferOverlayDismissal,
} from '../../../../services/ride-offer/overlay';
import { watchRideOffers } from '../../../../services/ride-offer/wake';
import { readCurrentPin, type CurrentPin } from '../../../../services/location/current-pin';
import { mapProvider } from '../../screens/HomeScreen/OrderSearchMap';
import {
  rideOfferAccept,
  rideOfferAddressLater,
  rideOfferApproach,
  rideOfferCod,
  rideOfferDecline,
  rideOfferDeclineNote,
  rideOfferDrop,
  rideOfferEarn,
  rideOfferEarnLabel,
  rideOfferPacked,
  rideOfferNewOrder,
  rideOfferPaid,
  rideOfferPrescription,
  rideOfferSecondsLabel,
  rideOfferSecondsLeft,
  rideOfferTrip,
} from '../../utils/copy';
import { offerMapRegion, pharmacyPin } from './offer-map';

export function RideOfferSheet({ token, offers }: { token: string; offers?: RideOfferApi }) {
  const api = useMemo(() => offers ?? createRideOfferApi(configuredApiBaseUrl()), [offers]);
  const [offer, setOffer] = useState(currentRideOffer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeRideOffer(() => setOffer(currentRideOffer())), []);

  const answer = useCallback(
    async (kind: 'approve' | 'deny', target: RideOffer) => {
      setBusy(true);
      setError(null);
      void setOfferOverlayBusy(true);
      try {
        if (kind === 'approve') {
          await api.approve(token, target.orderId);
          passRideOffer(target.orderId);
          publishActiveRide();
          await dismissOfferOverlay();
          return;
        }
        const next = await api.deny(token, target.orderId);
        passRideOffer(target.orderId);
        publishRideOffer(next.offer);
        if (next.offer && AppState.currentState !== 'active') {
          await presentOfferOverlay(next.offer);
          return;
        }
        await dismissOfferOverlay();
      } catch (caught) {
        setError(errorDetail(caught));
        void setOfferOverlayBusy(false);
      } finally {
        setBusy(false);
      }
    },
    [api, token],
  );

  useEffect(() => {
    if (!token) return undefined;
    return watchRideOffers(() => {
      void api
        .poll(token)
        .then((result) => publishRideOffer(result.offer))
        .catch(() => undefined);
    });
  }, [api, token]);

  useEffect(() => {
    return subscribeOfferOverlay((kind, orderId) => {
      const current = currentRideOffer();
      if (!current || current.orderId !== orderId) {
        void setOfferOverlayBusy(false);
        return;
      }
      void answer(kind, current);
    });
  }, [answer]);

  useEffect(() => watchOfferOverlayDismissal(), []);

  if (!offer) return null;
  const shown = offer;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => undefined}>
      <View style={styles.scrim}>
        <View style={styles.sheet}>
          <OfferHeader expiresAt={shown.expiresAt} />
          <OfferMap offer={shown} />
          <View style={styles.content}>
            <OfferBody offer={shown} error={error} />
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={rideOfferDecline}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => {
                  void answer('deny', shown);
                }}
                style={styles.decline}
              >
                <Text color={semantic.textOnBrand} style={styles.declineLabel}>
                  {rideOfferDecline}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={rideOfferAccept}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => {
                  void answer('approve', shown);
                }}
                style={styles.accept}
              >
                <Icon name="check" color={semantic.textOnBrand} size={18} />
                <Text color={semantic.textOnBrand} style={styles.acceptLabel}>
                  {rideOfferAccept}
                </Text>
              </Pressable>
            </View>
            <Text variant="footnote" color={semantic.textMuted} style={styles.note}>
              {rideOfferDeclineNote}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function OfferChip({
  label,
  color,
  backgroundColor,
}: {
  label: string;
  color: string;
  backgroundColor: string;
}) {
  return (
    <View style={[styles.chip, { backgroundColor }]}>
      <Text numberOfLines={1} style={[styles.chipLabel, { color }]}>
        {label}
      </Text>
    </View>
  );
}

function OfferHeader({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = rideOfferSecondsLeft(expiresAt, now);
  return (
    <View style={styles.header}>
      <View style={styles.kicker}>
        <View style={styles.dot} />
        <Text color={gold[300]} style={styles.kickerLabel}>
          {rideOfferNewOrder}
        </Text>
      </View>
      <View accessibilityLabel={rideOfferSecondsLabel(seconds)} style={styles.ring}>
        <Text color={gold[300]} style={styles.ringLabel}>
          {seconds}
        </Text>
      </View>
    </View>
  );
}

export const rideOfferMapTestId = 'ride-offer-map';

function OfferMap({ offer }: { offer: RideOffer }) {
  const pharmacy = pharmacyPin(offer.pharmacyLatitude, offer.pharmacyLongitude);
  const drop = pharmacyPin(offer.dropLatitude, offer.dropLongitude);
  const [rider, setRider] = useState<CurrentPin | null>(null);

  useEffect(() => {
    let live = true;
    void readCurrentPin().then((pin) => {
      if (live) setRider(pin);
    });
    return () => {
      live = false;
    };
  }, [offer.orderId]);

  if (!pharmacy) return null;
  const route = [rider, pharmacy, drop].filter((pin): pin is CurrentPin => pin != null);
  const region = offerMapRegion(rider, pharmacy, drop);
  const label = route.map((pin) => `${pin.latitude},${pin.longitude}`).join(' to ');

  return (
    <View testID={rideOfferMapTestId} accessibilityLabel={label} style={styles.map}>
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
        legalLabelInsets={{ top: 0, left: spacing.sm, bottom: spacing.sm, right: 0 }}
      >
        <Marker coordinate={pharmacy} pinColor={gold[300]} />
        {drop ? <Marker coordinate={drop} pinColor={brand.forest} /> : null}
        {rider ? <Marker coordinate={rider} pinColor={brand.green} /> : null}
        {route.length > 1 ? (
          <Polyline coordinates={route} strokeColor={brand.green} strokeWidth={4} />
        ) : null}
      </MapView>
    </View>
  );
}

function OfferBody({ offer, error }: { offer: RideOffer; error: string | null }) {
  return (
    <View style={styles.body}>
      <View style={styles.payRow}>
        <View style={styles.pay}>
          <Text variant="footnote" color={semantic.textMuted}>
            {rideOfferEarnLabel}
          </Text>
          <Text style={styles.earn}>{rideOfferEarn(offer.earnRupees)}</Text>
        </View>
        <View style={styles.tripBlock}>
          <Text style={styles.trip}>{rideOfferTrip(offer.tripMeters)}</Text>
          <Text variant="footnote" color={semantic.textMuted} style={styles.tripMeta}>
            {rideOfferApproach(offer.distanceMeters, offer.durationSeconds)}
          </Text>
        </View>
      </View>
      <View style={styles.chips}>
        {offer.requiresPrescription ? (
          <OfferChip
            label={rideOfferPrescription}
            color={semantic.danger}
            backgroundColor={semantic.dangerMuted}
          />
        ) : null}
        <OfferChip
          label={offer.cashOnDelivery ? rideOfferCod : rideOfferPaid}
          color={offer.cashOnDelivery ? gold.ink : brand.green}
          backgroundColor={offer.cashOnDelivery ? gold[100] : mint[100]}
        />
      </View>
      <View style={styles.ruleClip}>
        <View style={styles.rule} />
      </View>
      <View style={styles.stop}>
        <View style={styles.badge}>
          <Text style={styles.badgeLabel}>1</Text>
        </View>
        <View style={styles.stopCopy}>
          <Text style={styles.place}>{offer.pharmacyName}</Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {offer.pharmacyArea ? `${offer.pharmacyArea} · ${rideOfferPacked}` : rideOfferPacked}
          </Text>
        </View>
      </View>
      <View style={styles.stop}>
        <View style={styles.dropBadge}>
          <Icon name="home" color={semantic.textOnBrand} size={16} />
        </View>
        <View style={styles.stopCopy}>
          <Text style={styles.place}>{rideOfferDrop(offer.dropArea)}</Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {rideOfferAddressLater}
          </Text>
        </View>
      </View>
      {error ? (
        <Text variant="footnote" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: semantic.scrim,
  },
  sheet: {
    ...elevation.medium,
    overflow: 'hidden',
    borderTopLeftRadius: radii.huge,
    borderTopRightRadius: radii.huge,
    backgroundColor: semantic.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: brand.forest,
  },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: radii.pill, backgroundColor: gold[300] },
  kickerLabel: {
    fontFamily: fontFamily['700'],
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1.1,
  },
  ring: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: gold[300],
    borderRadius: radii.pill,
  },
  ringLabel: { fontFamily: fontFamily['700'], fontSize: 22, lineHeight: 26 },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  map: { height: 168 },
  mapFill: { flex: 1 },
  body: { gap: spacing.md },
  payRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  pay: { flexShrink: 0, gap: spacing.xxs },
  earn: {
    color: brand.green,
    fontFamily: fontFamily['800'],
    fontSize: 40,
    lineHeight: 44,
  },
  tripBlock: { flex: 1, alignItems: 'flex-end', gap: spacing.xxs },
  trip: {
    color: semantic.text,
    fontFamily: fontFamily['600'],
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'right',
  },
  tripMeta: { textAlign: 'right' },
  chips: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, overflow: 'hidden' },
  chip: {
    flexDirection: 'row',
    flexShrink: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  chipLabel: { fontFamily: fontFamily['700'], fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  ruleClip: { height: 1, overflow: 'hidden' },
  rule: { borderWidth: 1, borderStyle: 'dotted', borderColor: semantic.borderStrong },
  stop: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  stopCopy: { flex: 1, gap: spacing.xxs },
  place: { fontFamily: fontFamily['600'], fontSize: 17, lineHeight: 22 },
  badge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: gold[300],
  },
  badgeLabel: { color: semantic.text, fontFamily: fontFamily['700'] },
  dropBadge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: brand.forest,
  },
  actions: { flexDirection: 'row', gap: spacing.md },
  decline: {
    flex: 2,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xxl,
    backgroundColor: semantic.danger,
  },
  declineLabel: { fontFamily: fontFamily['700'], fontSize: 17 },
  accept: {
    flex: 3,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.xxl,
    backgroundColor: brand.forest,
  },
  acceptLabel: { color: semantic.textOnBrand, fontFamily: fontFamily['700'], fontSize: 17 },
  note: { textAlign: 'center' },
});
