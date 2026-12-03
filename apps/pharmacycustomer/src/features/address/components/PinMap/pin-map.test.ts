import { PIN_DELTA, pinFromRegion, pinRegion, recenterMap } from './pin-map';

describe('pin map', () => {
  it('builds a street-level region around the pin', () => {
    expect(pinRegion({ latitude: 12.9716, longitude: 77.5946 })).toEqual({
      latitude: 12.9716,
      longitude: 77.5946,
      latitudeDelta: PIN_DELTA,
      longitudeDelta: PIN_DELTA,
    });
    expect(pinRegion({ latitude: 12.95, longitude: 77.61 }, 0.02).latitudeDelta).toBe(0.02);
  });

  it('recenters only when a map handle is attached', () => {
    const map = { animateToRegion: jest.fn() };
    recenterMap(null, { latitude: 1, longitude: 2 });
    expect(map.animateToRegion).not.toHaveBeenCalled();
    recenterMap(map, { latitude: 12.95, longitude: 77.61 });
    expect(map.animateToRegion).toHaveBeenCalledWith(
      {
        latitude: 12.95,
        longitude: 77.61,
        latitudeDelta: PIN_DELTA,
        longitudeDelta: PIN_DELTA,
      },
      0,
    );
  });

  it('reads a region center and ignores anything else', () => {
    expect(pinFromRegion({ latitude: Number.NaN, longitude: 77.61 })).toBeNull();
    expect(pinFromRegion({ latitude: 12.95, longitude: Number.POSITIVE_INFINITY })).toBeNull();
    expect(
      pinFromRegion({ latitude: 'north' as unknown as number, longitude: 77.61 }),
    ).toBeNull();
    expect(
      pinFromRegion({ latitude: 12.95, longitude: 'east' as unknown as number }),
    ).toBeNull();
    expect(pinFromRegion({ latitude: 12.95, longitude: 77.61 })).toEqual({
      latitude: 12.95,
      longitude: 77.61,
    });
  });
});
