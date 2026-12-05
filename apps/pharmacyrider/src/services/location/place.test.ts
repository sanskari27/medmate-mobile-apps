import * as Location from 'expo-location';

import { placeLine, readPlaceLine } from './place';

jest.mock('expo-location', () => ({
  reverseGeocodeAsync: jest.fn(async () => [{ city: 'Bengaluru' }]),
}));

const pin = { latitude: 12.91, longitude: 77.61 };

describe('place line', () => {
  it('uses the formatted address, then a short locality, and skips a blank fix', async () => {
    expect(placeLine(null)).toBeNull();
    expect(placeLine(undefined)).toBeNull();
    expect(placeLine({ formattedAddress: '  4th Block, Jayanagar, Bengaluru  ' })).toBe(
      '4th Block, Jayanagar, Bengaluru',
    );
    expect(
      placeLine({
        formattedAddress: ' ',
        name: ' 100 Feet Road ',
        street: '100 feet road',
        district: '',
        subregion: 'Jayanagar',
        city: 'Bengaluru',
      }),
    ).toBe('100 Feet Road, Jayanagar, Bengaluru');
    expect(placeLine({ name: ' ', street: null, city: undefined })).toBeNull();

    const reverse = jest.fn(async () => [{ formattedAddress: 'BTM Layout, Bengaluru' }]);
    await expect(readPlaceLine(pin, reverse)).resolves.toBe('BTM Layout, Bengaluru');
    expect(reverse).toHaveBeenCalledWith(pin);

    await expect(readPlaceLine(pin)).resolves.toBe('Bengaluru');
    expect(Location.reverseGeocodeAsync).toHaveBeenCalledWith(pin);

    await expect(readPlaceLine(pin, async () => [])).resolves.toBeNull();
    await expect(readPlaceLine(pin, async () => null)).resolves.toBeNull();
    await expect(
      readPlaceLine(pin, async () => {
        throw new Error('geocoder');
      }),
    ).resolves.toBeNull();
  });
});
