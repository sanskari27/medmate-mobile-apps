import type { AddressPin } from '../../types/address';

export const BENGALURU_PIN: AddressPin = { latitude: 12.9716, longitude: 77.5946 };

export const pinMapTestId = 'pin-map';

/** Roughly street-level zoom for the delivery pin. */
export const PIN_DELTA = 0.008;

export type PinRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

type MapHandle = {
  animateToRegion: (region: PinRegion, duration?: number) => void;
};

export function pinRegion(pin: AddressPin, delta: number = PIN_DELTA): PinRegion {
  return {
    latitude: pin.latitude,
    longitude: pin.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

export function pinFromRegion(region: {
  latitude: number;
  longitude: number;
}): AddressPin | null {
  const { latitude, longitude } = region;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

export function recenterMap(map: MapHandle | null, pin: AddressPin): void {
  if (!map) return;
  map.animateToRegion(pinRegion(pin), 0);
}
