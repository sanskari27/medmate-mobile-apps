import { Icon } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

import type { AddressPin } from '../../types/address';
import { mapLabel } from '../../utils/copy';
import { pinFromRegion, pinMapTestId, pinRegion, recenterMap } from './pin-map';
import { usePinMapStyles } from './PinMap.styles';

export type PinMapProps = {
  center: AddressPin;
  onMove: (pin: AddressPin) => void;
  onGestureStart: () => void;
  onGestureEnd: () => void;
  children?: ReactNode;
};

/** Google on Android. Apple Maps on iOS until a native build embeds the Google iOS key. */
function mapProvider(): typeof PROVIDER_GOOGLE | undefined {
  return Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;
}

export function PinMap({ center, onMove, onGestureStart, onGestureEnd, children }: PinMapProps) {
  const styles = usePinMapStyles();
  const mapRef = useRef<MapView>(null);
  const placed = useRef(center);
  const userGesture = useRef(false);

  useEffect(() => {
    if (
      placed.current.latitude === center.latitude &&
      placed.current.longitude === center.longitude
    ) {
      return;
    }
    placed.current = center;
    userGesture.current = false;
    recenterMap(mapRef.current, center);
  }, [center]);

  return (
    <View
      style={styles.frame}
      accessibilityLabel={mapLabel}
      onTouchStart={onGestureStart}
      onTouchEnd={onGestureEnd}
      onTouchCancel={onGestureEnd}
    >
      <MapView
        ref={mapRef}
        testID={pinMapTestId}
        style={styles.map}
        provider={mapProvider()}
        initialRegion={pinRegion(center)}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onPanDrag={() => {
          userGesture.current = true;
        }}
        onRegionChangeComplete={(region) => {
          if (!userGesture.current) return;
          userGesture.current = false;
          const pin = pinFromRegion(region);
          if (!pin) return;
          placed.current = pin;
          onMove(pin);
        }}
      />
      <View pointerEvents="none" style={styles.pin}>
        <Icon name="pin" size={24} color={brand.gold} />
      </View>
      {children}
    </View>
  );
}
