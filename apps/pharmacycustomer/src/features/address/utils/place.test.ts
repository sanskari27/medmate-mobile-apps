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
      line2: '',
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
      await expect(readPlace(12.3, 76.6)).resolves.toEqual({
        city: 'Mysuru',
        pincode: '570001',
        line2: '',
      });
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
      line2: '',
    });
  });

  it('uses the street alone when there is no street number', async () => {
    const reverse = jest.fn(async () => [
      place('Bengaluru', '560011', { street: ' 7th Cross ', district: 'Jayanagar' }),
    ]);
    await expect(readPlace(12.97, 77.59, reverse)).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560011',
      line2: '7th Cross, Jayanagar',
    });
  });

  it('joins street number, street, and area for line2', async () => {
    const reverse = jest.fn(async () => [
      place('Bengaluru', '560011', {
        streetNumber: ' 12 ',
        street: ' 7th Cross ',
        district: ' Jayanagar ',
      }),
    ]);
    await expect(readPlace(12.97, 77.59, reverse)).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560011',
      line2: '12 7th Cross, Jayanagar',
    });
  });

  it('keeps a street that already includes the number and uses subregion when district is the city', async () => {
    const reverse = jest.fn(async () => [
      place('Bengaluru', '560011', {
        streetNumber: '12',
        street: '12 7th Cross',
        district: 'Bengaluru',
        subregion: 'Jayanagar',
      }),
    ]);
    await expect(readPlace(12.97, 77.59, reverse)).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560011',
      line2: '12 7th Cross, Jayanagar',
    });
  });

  it('uses the street number alone, then name, then formatted address', async () => {
    await expect(
      readPlace(
        12.97,
        77.59,
        jest.fn(async () => [place('Bengaluru', '560011', { streetNumber: ' 42 ' })]),
      ),
    ).resolves.toEqual({ city: 'Bengaluru', pincode: '560011', line2: '42' });
    await expect(
      readPlace(
        12.97,
        77.59,
        jest.fn(async () => [place('Bengaluru', '560011', { name: ' 7th Cross ' })]),
      ),
    ).resolves.toEqual({ city: 'Bengaluru', pincode: '560011', line2: '7th Cross' });
    await expect(
      readPlace(
        12.97,
        77.59,
        jest.fn(async () => [
          place('Bengaluru', '560011', {
            name: 'Bengaluru',
            formattedAddress: ' 7th Cross, Jayanagar ',
          }),
        ]),
      ),
    ).resolves.toEqual({
      city: 'Bengaluru',
      pincode: '560011',
      line2: '7th Cross, Jayanagar',
    });
  });

  it('skips a duplicate area and a pincode used as the street', async () => {
    await expect(
      readPlace(
        12.97,
        77.59,
        jest.fn(async () => [
          place('Bengaluru', '560011', { street: '7th Cross', district: '7th Cross' }),
        ]),
      ),
    ).resolves.toEqual({ city: 'Bengaluru', pincode: '560011', line2: '7th Cross' });
    await expect(
      readPlace(
        12.97,
        77.59,
        jest.fn(async () => [place('Bengaluru', '560011', { street: '560011' })]),
      ),
    ).resolves.toEqual({ city: 'Bengaluru', pincode: '560011', line2: '' });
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
