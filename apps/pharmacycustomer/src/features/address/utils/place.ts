import * as Location from 'expo-location';

export type MapPlace = {
  city: string;
  pincode: string;
  line2: string;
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
  return { city, pincode, line2: readLine2(address, city, pincode) };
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

function readLine2(
  address: Location.LocationGeocodedAddress,
  city: string,
  pincode: string,
): string {
  const skip = new Set([city.toLowerCase(), pincode]);
  const street = joinStreet(address.streetNumber, address.street);
  const area = readArea(address, skip);
  const parts: string[] = [];
  pushPart(parts, skip, street);
  pushPart(parts, skip, area);
  if (parts.length > 0) return parts.join(', ');
  const name = clean(address.name);
  if (name && !skip.has(name.toLowerCase())) return name;
  return clean(address.formattedAddress) ?? '';
}

function readArea(address: Location.LocationGeocodedAddress, skip: Set<string>): string | null {
  for (const value of [address.district, address.subregion]) {
    const part = clean(value);
    if (part && !skip.has(part.toLowerCase())) return part;
  }
  return null;
}

function joinStreet(streetNumber: string | null, street: string | null): string | null {
  const number = clean(streetNumber);
  const road = clean(street);
  if (number && road) {
    if (road.toLowerCase().includes(number.toLowerCase())) return road;
    return `${number} ${road}`;
  }
  return road ?? number;
}

function pushPart(parts: string[], skip: Set<string>, value: string | null) {
  if (!value) return;
  const folded = value.toLowerCase();
  if (skip.has(folded)) return;
  skip.add(folded);
  parts.push(value);
}

function clean(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
