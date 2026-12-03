import * as Location from 'expo-location';

import { readCurrentPin } from './current-pin';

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
    permission.mockResolvedValue(denied);
    services.mockReset();
    services.mockResolvedValue(true);
    last.mockReset();
    last.mockResolvedValue(null);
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
