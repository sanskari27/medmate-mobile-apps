import * as Location from 'expo-location';

export type MapPlace = {
  city: string;
  pincode: string;
};

export type ReverseGeocode = (
  coords: Location.LocationGeocodedLocation,
) => Promise<Location.LocationGeocodedAddress[]>;

const cityKeys = ['city', 'district', 'subregion', 'name', 'region'] as const;

export async function readPlace(
  latitude: number,
  longitude: number,
  reverse: ReverseGeocode = (coords) => Location.reverseGeocodeAsync(coords),
): Promise<MapPlace | null> {
  try {
    const results = await reverse({ latitude, longitude });
    if (!Array.isArray(results) || results.length === 0) return null;
    return mapPlace(results[0]);
  } catch {
    return null;
  }
}

function mapPlace(address: Location.LocationGeocodedAddress): MapPlace | null {
  const pincode = readPincode(address.postalCode);
  if (!pincode) return null;
  const city = readCity(address) ?? (pincode.startsWith('560') ? 'Bengaluru' : null);
  if (!city) return null;
  return { city, pincode };
}

function readCity(address: Location.LocationGeocodedAddress): string | null {
  for (const key of cityKeys) {
    const value = address[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function readPincode(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '');
  if (!/^\d{6}$/.test(digits)) return null;
  return digits;
}
