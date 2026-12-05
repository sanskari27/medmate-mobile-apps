import { Icon } from '@medmate/base-components';
import { semantic, spacing } from '@medmate/theme';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Platform, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

import type { CurrentPin } from '../../../../services/location/current-pin';
import { homeStyles as styles } from './HomeScreen.styles';

export const orderSearchMapTestId = 'order-search-map';

/** South Bengaluru, used when the rider has not shared a position. */
export const homeMapCenter: CurrentPin = { latitude: 12.9165, longitude: 77.6101 };

const homeMapDelta = 0.02;

export type SearchRegion = CurrentPin & {
  latitudeDelta: number;
  longitudeDelta: number;
};

export function searchRegion(pin: CurrentPin): SearchRegion {
  return {
    latitude: pin.latitude,
    longitude: pin.longitude,
    latitudeDelta: homeMapDelta,
    longitudeDelta: homeMapDelta,
  };
}

/** Google on Android. Apple Maps on iOS until a native build embeds the Google iOS key. */
export function mapProvider(platform: string): typeof PROVIDER_GOOGLE | undefined {
  if (platform === 'android') return PROVIDER_GOOGLE;
  return undefined;
}

export function OrderSearchMap({ center }: { center: CurrentPin }) {
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let stop = false;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (stop || reduced) return;
      loop.start();
    });
    return () => {
      stop = true;
      loop.stop();
    };
  }, [ring]);

  const scale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.7] });
  const opacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  return (
    <View
      testID={orderSearchMapTestId}
      accessibilityLabel={`${center.latitude},${center.longitude}`}
      style={styles.map}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <MapView
        style={styles.mapFill}
        provider={mapProvider(Platform.OS)}
        region={searchRegion(center)}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        showsUserLocation={false}
        showsMyLocationButton={false}
        pointerEvents="none"
        legalLabelInsets={
          Platform.OS === 'ios'
            ? { top: 0, left: spacing.sm, bottom: spacing.sm, right: 0 }
            : undefined
        }
      />
      <View pointerEvents="none" style={styles.marker}>
        <Animated.View style={[styles.pulse, { opacity, transform: [{ scale }] }]} />
        <View style={styles.riderBadge}>
          <Icon name="scooter" size={26} color={semantic.textOnGold} />
        </View>
      </View>
    </View>
  );
}
