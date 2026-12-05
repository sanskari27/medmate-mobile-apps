import * as Location from 'expo-location';

import type { CurrentPin } from './current-pin';

export type PlaceAddress = {
  name?: string | null;
  street?: string | null;
  district?: string | null;
  subregion?: string | null;
  city?: string | null;
  formattedAddress?: string | null;
};

export type ReverseGeocode = (pin: CurrentPin) => Promise<PlaceAddress[] | null>;

const placeKeys = ['name', 'street', 'district', 'subregion', 'city'] as const;

export function placeLine(address: PlaceAddress | null | undefined): string | null {
  if (!address) return null;
  const formatted = clean(address.formattedAddress);
  if (formatted) return formatted;
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const key of placeKeys) {
    const part = clean(address[key]);
    if (!part) continue;
    const folded = part.toLowerCase();
    if (seen.has(folded)) continue;
    seen.add(folded);
    parts.push(part);
  }
  if (parts.length === 0) return null;
  return parts.slice(0, 3).join(', ');
}

export async function readPlaceLine(
  pin: CurrentPin,
  reverse: ReverseGeocode = (coords) => Location.reverseGeocodeAsync(coords),
): Promise<string | null> {
  try {
    const results = await reverse(pin);
    if (!Array.isArray(results) || results.length === 0) return null;
    return placeLine(results[0]);
  } catch {
    return null;
  }
}

function clean(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
