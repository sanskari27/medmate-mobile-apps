import * as Location from 'expo-location';

import { riderLocationBody, type RiderLocationBody } from './rider-fix';

export type CurrentPin = {
  latitude: number;
  longitude: number;
};

/** A fresh cached fix is enough. Older ones fall through to a new reading. */
const cachedMaxAgeMs = 15_000;

/**
 * Android crashes inside the system location-accuracy dialog when the network
 * provider is off. Read the position without opening that dialog.
 */
const positionOptions: Location.LocationOptions = {
  accuracy: Location.Accuracy.Balanced,
  mayShowUserSettingsDialog: false,
};

export async function readCurrentPin(): Promise<CurrentPin | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') return null;
    if (!(await Location.hasServicesEnabledAsync())) return null;
    const cached = pinFrom(await Location.getLastKnownPositionAsync({ maxAge: cachedMaxAgeMs }));
    if (cached) return cached;
    return pinFrom(await Location.getCurrentPositionAsync(positionOptions));
  } catch {
    return null;
  }
}

/** A fresh reading for the duty ping. The home map can keep using a cached pin. */
export async function readRiderFix(): Promise<RiderLocationBody | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') return null;
    if (!(await Location.hasServicesEnabledAsync())) return null;
    const position = await Location.getCurrentPositionAsync(positionOptions);
    return riderLocationBody(position.coords);
  } catch {
    return null;
  }
}

function pinFrom(
  position: { coords: { latitude: number; longitude: number } } | null,
): CurrentPin | null {
  if (!position) return null;
  const { latitude, longitude } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}
