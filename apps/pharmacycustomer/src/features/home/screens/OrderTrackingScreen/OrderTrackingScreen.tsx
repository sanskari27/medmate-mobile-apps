import { Icon, Text } from '@medmate/base-components';
import { semantic } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { AccountFrame } from '../../../profile/components/AccountFrame';
import { createTrackingApi, type TrackingApi, type TrackingEnd } from '../../api/tracking';
import {
  orderPlacedShortId,
  orderPlacedStatusLabel,
  orderTrackingCancelled,
  orderTrackingDelivered,
  orderTrackingDistance,
  orderTrackingEta,
  orderTrackingExpired,
  orderTrackingStub,
  orderTrackingTitle,
} from '../../utils/copy';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';

type Pin = { latitude: number; longitude: number };

export function OrderTrackingScreen({ tracking }: { tracking?: TrackingApi }) {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'OrderTracking'>>();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? '');
  const client = useMemo(() => tracking ?? createTrackingApi(configuredApiBaseUrl()), [tracking]);
  const [pin, setPin] = useState<Pin | null>(null);
  const [meters, setMeters] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [ended, setEnded] = useState<TrackingEnd | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const orderId = route.params.orderId;

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    void client
      .snapshot(token, orderId)
      .then((snapshot) => {
        if (!live) return;
        if (snapshot.latitude != null && snapshot.longitude != null) {
          setPin({ latitude: snapshot.latitude, longitude: snapshot.longitude });
        }
        setMeters(snapshot.distanceMeters);
        setSeconds(snapshot.durationSeconds);
        setStatus(snapshot.status);
        if (snapshot.status === 'DELIVERED') setEnded('delivered');
        if (snapshot.status === 'CANCELLED') setEnded('cancelled');
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [client, orderId, token]);

  useEffect(() => {
    if (!token || ended) return undefined;
    return client.watch(
      token,
      orderId,
      (fix) => {
        setPin({ latitude: fix.latitude, longitude: fix.longitude });
        setMeters(fix.distanceMeters);
        setSeconds(fix.durationSeconds);
      },
      setEnded,
      setStatus,
    );
  }, [client, ended, orderId, token]);

  const statusLine = ended || !status ? null : orderPlacedStatusLabel(status);
  const distance = orderTrackingDistance(meters);
  const eta = orderTrackingEta(seconds);
  const note =
    ended === 'delivered'
      ? orderTrackingDelivered
      : ended === 'cancelled'
        ? orderTrackingCancelled
        : ended === 'expired'
          ? orderTrackingExpired
          : pin
            ? null
            : orderTrackingStub;

  return (
    <AccountFrame title={orderTrackingTitle} onBack={() => navigation.goBack()}>
      <View style={styles.stack}>
        <Text variant="title3">{orderPlacedShortId(orderId)}</Text>
        {statusLine ? <Text variant="headline">{statusLine}</Text> : null}
        {pin ? (
          <View
            style={styles.map}
            accessibilityLabel={`${pin.latitude},${pin.longitude}`}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <MapView
              style={styles.mapFill}
              provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
              region={{
                latitude: pin.latitude,
                longitude: pin.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
              showsCompass={false}
              showsUserLocation={false}
              showsMyLocationButton={false}
              pointerEvents="none"
            />
            <View pointerEvents="none" style={styles.pin}>
              <Icon name="scooter" size={22} color={semantic.textOnGold} />
            </View>
          </View>
        ) : null}
        {distance ? <Text variant="headline">{distance}</Text> : null}
        {eta ? (
          <Text variant="footnote" color={semantic.textSecondary}>
            {eta}
          </Text>
        ) : null}
        {note ? <Text color={semantic.textMuted}>{note}</Text> : null}
      </View>
    </AccountFrame>
  );
}
