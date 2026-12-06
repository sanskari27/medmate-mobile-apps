import { Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Svg, { Path } from 'react-native-svg';

import type { CurrentPin } from '../../../../services/location/current-pin';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { offerMapRegion, pharmacyPin } from '../../components/RideOfferSheet/offer-map';
import { SlideToConfirm } from '../../components/SlideToConfirm/SlideToConfirm';
import {
  orderTrackingArrivedCustomer,
  orderTrackingCallCustomer,
  orderTrackingCustomer,
  orderTrackingCustomerNote,
  orderTrackingLandmark,
  orderTrackingNavigate,
  orderTrackingRx,
} from '../../utils/copy';
import { homeMapCenter, mapProvider, searchRegion } from '../HomeScreen/OrderSearchMap';
import { readDropPin, routeLabel } from './drop-pin';
import { tripMapTestId } from './map-id';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';
import { trackingPressStyle } from './press';
import { collectLabel, mapsDestinationUrl, pharmacyTel, type PharmacyTrip } from './trip';

export function CustomerStop({
  trip,
  onOpen,
}: {
  trip: PharmacyTrip;
  onOpen: (url: string | null) => void;
}) {
  const drop = trip.drop;
  const name = drop.name || orderTrackingCustomer;
  const [rider, setRider] = useState<CurrentPin | null>(null);
  const [pin, setPin] = useState<CurrentPin | null>(() =>
    pharmacyPin(drop.latitude, drop.longitude),
  );

  useEffect(() => {
    let live = true;
    void readCurrentPin().then((fix) => {
      if (live) setRider(fix);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    void readDropPin(drop).then((next) => {
      if (live) setPin(next);
    });
    return () => {
      live = false;
    };
  }, [drop]);

  const place = pin ? { ...drop, latitude: pin.latitude, longitude: pin.longitude } : drop;
  const callUrl = pharmacyTel(drop.phone);
  const mapsUrl = mapsDestinationUrl(place);
  const focus = pin ?? rider ?? homeMapCenter;
  const region = pin ? offerMapRegion(rider, pin) : searchRegion(focus);
  const label = routeLabel(rider, pin) ?? `${focus.latitude},${focus.longitude}`;

  return (
    <View>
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
          {pin ? <Marker coordinate={pin} pinColor={brand.forest} /> : null}
          {rider ? (
            <>
              <Marker coordinate={rider} pinColor={brand.green} />
              {pin ? (
                <Polyline coordinates={[rider, pin]} strokeColor={brand.green} strokeWidth={4} />
              ) : null}
            </>
          ) : null}
        </MapView>
      </View>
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
            <View style={styles.homeMark}>
              <Icon name="home" size={20} color={semantic.textOnBrand} />
            </View>
            <View style={styles.storeCopy}>
              <Text numberOfLines={1} style={styles.storeName}>
                {name}
              </Text>
              {drop.address ? (
                <Text numberOfLines={2} color={semantic.textMuted} style={styles.subtitle}>
                  {drop.address}
                </Text>
              ) : null}
              {drop.landmark ? (
                <Text numberOfLines={1} color={semantic.textSecondary} style={styles.landmark}>
                  {orderTrackingLandmark(drop.landmark)}
                </Text>
              ) : null}
            </View>
          </View>
          {drop.note ? (
            <View style={styles.noteBox}>
              <View style={styles.noteIcon}>
                <Icon name="chat" size={18} color={gold.ink} />
              </View>
              <View style={styles.noteCopy}>
                <Text color={gold.ink} style={styles.noteTitle}>
                  {orderTrackingCustomerNote}
                </Text>
                <Text color={semantic.textSecondary} style={styles.noteBody}>
                  {drop.note}
                </Text>
              </View>
            </View>
          ) : null}
          <View style={styles.door}>
            <View style={styles.actionSlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={orderTrackingCallCustomer}
                accessibilityState={{ disabled: !callUrl }}
                disabled={!callUrl}
                onPress={() => onOpen(callUrl)}
              >
                {(state) => (
                  <View
                    style={trackingPressStyle(
                      [styles.action, styles.call, styles.doorAction],
                      state,
                    )}
                  >
                    <View style={styles.actionIcon}>
                      <Icon name="phone" size={18} color={brand.forest} />
                    </View>
                    <Text numberOfLines={1} color={brand.forest} style={styles.actionLabel}>
                      {orderTrackingCallCustomer}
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
                onPress={() => onOpen(mapsUrl)}
              >
                {(state) => (
                  <View
                    style={trackingPressStyle(
                      [styles.action, styles.navigate, styles.doorAction],
                      state,
                    )}
                  >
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
        </View>
        <SlideToConfirm label={orderTrackingArrivedCustomer} onConfirm={holdCustomerArrival} />
      </View>
    </View>
  );
}

function holdCustomerArrival(): void {
  // Mark order complete is the next step, so arrival does not post yet.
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
