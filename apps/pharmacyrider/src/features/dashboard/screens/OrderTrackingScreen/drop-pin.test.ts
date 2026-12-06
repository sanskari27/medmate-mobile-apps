import * as Location from 'expo-location';

import { dropQuery, readDropPin, routeLabel } from './drop-pin';
import { emptyDrop, type TripDrop } from './trip';

const drop: TripDrop = {
  ...emptyDrop,
  address: '#42, 2nd Cross',
  landmark: 'Opp. Ganesha temple',
  latitude: 12.95,
  longitude: 77.62,
};

describe('drop pin', () => {
  it('keeps a known pin and geocodes a street address', async () => {
    jest.mocked(Location.geocodeAsync).mockClear();
    await expect(readDropPin(drop)).resolves.toEqual({ latitude: 12.95, longitude: 77.62 });
    expect(Location.geocodeAsync).not.toHaveBeenCalled();
    expect(dropQuery(drop)).toBe('#42, 2nd Cross, Opp. Ganesha temple');
    expect(dropQuery({ ...drop, address: '  ', landmark: null })).toBeNull();
    expect(dropQuery({ ...emptyDrop, landmark: 'Temple' })).toBe('Temple');
    jest
      .mocked(Location.geocodeAsync)
      .mockResolvedValueOnce([{ latitude: 12.92, longitude: 77.6 }] as never);
    await expect(readDropPin({ ...drop, latitude: null, longitude: null })).resolves.toEqual({
      latitude: 12.92,
      longitude: 77.6,
    });
    jest.mocked(Location.geocodeAsync).mockResolvedValueOnce([] as never);
    await expect(readDropPin({ ...emptyDrop, address: 'BTM' })).resolves.toBeNull();
    jest
      .mocked(Location.geocodeAsync)
      .mockResolvedValueOnce([{ latitude: Number.NaN, longitude: 77.6 }] as never);
    await expect(readDropPin({ ...emptyDrop, address: 'BTM' })).resolves.toBeNull();
    jest.mocked(Location.geocodeAsync).mockRejectedValueOnce(new Error('offline'));
    await expect(readDropPin({ ...emptyDrop, address: 'BTM' })).resolves.toBeNull();
    await expect(readDropPin(emptyDrop)).resolves.toBeNull();
    expect(routeLabel(null, null)).toBeNull();
    expect(routeLabel({ latitude: 1, longitude: 2 }, null)).toBe('1,2');
    expect(routeLabel(null, { latitude: 3, longitude: 4 })).toBe('3,4');
    expect(routeLabel({ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 })).toBe(
      '1,2 to 3,4',
    );
  });
});
