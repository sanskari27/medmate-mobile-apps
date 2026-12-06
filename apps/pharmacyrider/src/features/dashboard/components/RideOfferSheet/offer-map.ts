import type { CurrentPin } from '../../../../services/location/current-pin';

const singlePointDelta = 0.02;
const minSpan = 0.012;
const spanPad = 1.8;

export type OfferMapRegion = CurrentPin & {
  latitudeDelta: number;
  longitudeDelta: number;
};

export function pharmacyPin(latitude: number | null, longitude: number | null): CurrentPin | null {
  if (latitude == null || longitude == null) return null;
  return { latitude, longitude };
}

/** Frames the rider and the pharmacy. A missing rider stays on the pharmacy. */
export function offerMapRegion(rider: CurrentPin | null, pharmacy: CurrentPin): OfferMapRegion {
  if (!rider) {
    return {
      latitude: pharmacy.latitude,
      longitude: pharmacy.longitude,
      latitudeDelta: singlePointDelta,
      longitudeDelta: singlePointDelta,
    };
  }
  return {
    latitude: (rider.latitude + pharmacy.latitude) / 2,
    longitude: (rider.longitude + pharmacy.longitude) / 2,
    latitudeDelta: Math.max(Math.abs(rider.latitude - pharmacy.latitude) * spanPad, minSpan),
    longitudeDelta: Math.max(Math.abs(rider.longitude - pharmacy.longitude) * spanPad, minSpan),
  };
}
