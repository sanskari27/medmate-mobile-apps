import * as Location from 'expo-location';

import { readCurrentPin, readRiderFix } from './current-pin';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const permission = jest.mocked(Location.requestForegroundPermissionsAsync);
const services = jest.mocked(Location.hasServicesEnabledAsync);
const last = jest.mocked(Location.getLastKnownPositionAsync);
const position = jest.mocked(Location.getCurrentPositionAsync);

const granted = { status: 'granted' } as Awaited<
  ReturnType<typeof Location.requestForegroundPermissionsAsync>
>;
const denied = { status: 'denied' } as Awaited<
  ReturnType<typeof Location.requestForegroundPermissionsAsync>
>;

function fix(latitude: number, longitude: number) {
  return { coords: { latitude, longitude } } as Awaited<
    ReturnType<typeof Location.getCurrentPositionAsync>
  >;
}

describe('readCurrentPin', () => {
  afterEach(() => {
    permission.mockReset();
    services.mockReset();
    last.mockReset();
    position.mockReset();
  });

  it('asks before reading and skips the position when permission or services are off', async () => {
    permission.mockResolvedValueOnce(denied);
    await expect(readCurrentPin()).resolves.toBeNull();
    expect(services).not.toHaveBeenCalled();
    expect(position).not.toHaveBeenCalled();

    permission.mockResolvedValueOnce(granted);
    services.mockResolvedValueOnce(false);
    await expect(readCurrentPin()).resolves.toBeNull();
    expect(last).not.toHaveBeenCalled();
    expect(position).not.toHaveBeenCalled();
  });

  it('uses a fresh cached fix and otherwise reads a position without the Android settings dialog', async () => {
    permission.mockResolvedValue(granted);
    services.mockResolvedValue(true);
    last.mockResolvedValueOnce(fix(Number.NaN, 77));
    position.mockResolvedValueOnce(fix(12.93, Number.POSITIVE_INFINITY));
    await expect(readCurrentPin()).resolves.toBeNull();

    last.mockResolvedValueOnce(null);
    position.mockResolvedValueOnce(fix(12.93, 77.58));
    await expect(readCurrentPin()).resolves.toEqual({ latitude: 12.93, longitude: 77.58 });
    expect(position).toHaveBeenCalledWith({
      accuracy: Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: false,
    });

    last.mockResolvedValueOnce(fix(12.91, 77.55));
    await expect(readCurrentPin()).resolves.toEqual({ latitude: 12.91, longitude: 77.55 });
    expect(position).toHaveBeenCalledTimes(2);

    permission.mockRejectedValueOnce(new Error('unavailable'));
    await expect(readCurrentPin()).resolves.toBeNull();
  });
});

describe('readRiderFix', () => {
  afterEach(() => {
    permission.mockReset();
    services.mockReset();
    position.mockReset();
  });

  it('reads a fresh fix and omits motion the server would reject', async () => {
    permission.mockResolvedValueOnce(denied);
    await expect(readRiderFix()).resolves.toBeNull();

    permission.mockResolvedValueOnce(granted);
    services.mockResolvedValueOnce(false);
    await expect(readRiderFix()).resolves.toBeNull();

    permission.mockResolvedValueOnce(granted);
    services.mockResolvedValueOnce(true);
    position.mockResolvedValueOnce({
      coords: { latitude: 12.9, longitude: 77.6, accuracy: 8, speed: 3, heading: 90 },
    } as Awaited<ReturnType<typeof Location.getCurrentPositionAsync>>);
    await expect(readRiderFix()).resolves.toEqual({
      latitude: 12.9,
      longitude: 77.6,
      accuracy: 8,
      speed: 3,
      heading: 90,
    });

    permission.mockRejectedValueOnce(new Error('unavailable'));
    await expect(readRiderFix()).resolves.toBeNull();
  });
});
