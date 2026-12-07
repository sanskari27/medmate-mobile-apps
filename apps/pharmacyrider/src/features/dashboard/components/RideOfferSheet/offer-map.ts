import type { CurrentPin } from '../../../../services/location/current-pin';

/** Street-level floor. About 450m, so a short hop zooms in instead of a neighbourhood. */
const singlePointDelta = 0.004;
const minSpan = 0.004;
const spanPad = 1.8;

export type OfferMapRegion = CurrentPin & {
  latitudeDelta: number;
  longitudeDelta: number;
};

export function pharmacyPin(latitude: number | null, longitude: number | null): CurrentPin | null {
  if (latitude == null || longitude == null) return null;
  return { latitude, longitude };
}

/** Frames the rider, the pharmacy, and the customer drop. A lone pharmacy stays centered. */
export function offerMapRegion(
  rider: CurrentPin | null,
  pharmacy: CurrentPin,
  drop: CurrentPin | null = null,
): OfferMapRegion {
  const points = [pharmacy, ...(rider ? [rider] : []), ...(drop ? [drop] : [])];
  if (points.length === 1) {
    return {
      latitude: pharmacy.latitude,
      longitude: pharmacy.longitude,
      latitudeDelta: singlePointDelta,
      longitudeDelta: singlePointDelta,
    };
  }
  const latitudes = points.map((pin) => pin.latitude);
  const longitudes = points.map((pin) => pin.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta: Math.max((maxLatitude - minLatitude) * spanPad, minSpan),
    longitudeDelta: Math.max((maxLongitude - minLongitude) * spanPad, minSpan),
  };
}
