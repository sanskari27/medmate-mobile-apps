import * as Location from 'expo-location';

import type { CurrentPin } from '../../../../services/location/current-pin';
import type { TripDrop } from './trip';

export async function readDropPin(drop: TripDrop): Promise<CurrentPin | null> {
  const known = placed(drop.latitude, drop.longitude);
  if (known) return known;
  const query = dropQuery(drop);
  if (!query) return null;
  try {
    const hits = await Location.geocodeAsync(query);
    const first = hits[0];
    if (!first) return null;
    return placed(first.latitude, first.longitude);
  } catch {
    return null;
  }
}

export function dropQuery(drop: TripDrop): string | null {
  const parts = [drop.address, drop.landmark].filter((part): part is string =>
    Boolean(part?.trim()),
  );
  if (parts.length === 0) return null;
  return parts.join(', ');
}

export function routeLabel(rider: CurrentPin | null, pin: CurrentPin | null): string | null {
  if (rider && pin) return `${formatPin(rider)} to ${formatPin(pin)}`;
  if (pin) return formatPin(pin);
  if (rider) return formatPin(rider);
  return null;
}

function placed(latitude: number | null, longitude: number | null): CurrentPin | null {
  if (latitude == null || longitude == null) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

function formatPin(pin: CurrentPin): string {
  return `${pin.latitude},${pin.longitude}`;
}
