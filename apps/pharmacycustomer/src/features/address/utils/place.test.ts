import * as Location from 'expo-location';

import { readPlace } from './place';

function place(
  city: string | null,
  postalCode: string | null,
  extra: Partial<Location.LocationGeocodedAddress> = {},
): Location.LocationGeocodedAddress {
  return {
    city,
    district: null,
    streetNumber: null,
    street: null,
    subregion: null,
    region: null,
    postalCode,
    country: null,
    name: null,
    isoCountryCode: null,
    timezone: null,
    ...extra,
    formattedAddress: extra.formattedAddress ?? null,
  };
}

describe('place lookup', () => {
  it('reads a city and a 6-digit pincode from reverse geocode', async () => {
    const reverse = jest.fn(async () => [place(' Bengaluru ', '560 011')]);
    await expect(readPlace(12.97, 77.59, reverse)).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560011',
    });
    expect(reverse).toHaveBeenCalledWith({ latitude: 12.97, longitude: 77.59 });
  });

  it('uses expo-location and falls back through locality names', async () => {
    const reverse = jest.fn(async () => [
      place(null, '570001', { district: '  ', subregion: ' Mysuru ' }),
    ]);
    const previous = Location.reverseGeocodeAsync;
    (Location as unknown as { reverseGeocodeAsync: typeof reverse }).reverseGeocodeAsync = reverse;
    try {
      await expect(readPlace(12.3, 76.6)).resolves.toEqual({ city: 'Mysuru', pincode: '570001' });
    } finally {
      (Location as unknown as { reverseGeocodeAsync: typeof previous }).reverseGeocodeAsync =
        previous;
    }
  });

  it('names Bengaluru when a 560 pincode has no locality', async () => {
    const reverse = jest.fn(async () => [place(null, '560001')]);
    await expect(readPlace(12.97, 77.59, reverse)).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560001',
    });
  });

  it('returns nothing when the spot cannot be read', async () => {
    await expect(
      readPlace(
        1,
        2,
        jest.fn(async () => [place(null, '400001')]),
      ),
    ).resolves.toBeNull();
    await expect(
      readPlace(
        1,
        2,
        jest.fn(async () => [place('Pune', '4110011')]),
      ),
    ).resolves.toBeNull();
    await expect(
      readPlace(
        1,
        2,
        jest.fn(async () => [place('Pune', null)]),
      ),
    ).resolves.toBeNull();
    await expect(
      readPlace(
        1,
        2,
        jest.fn(async () => []),
      ),
    ).resolves.toBeNull();
    await expect(
      readPlace(
        1,
        2,
        jest.fn(async () => {
          throw new Error('offline');
        }),
      ),
    ).resolves.toBeNull();
  });
});
