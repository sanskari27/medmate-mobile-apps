import { brand } from '@medmate/theme';
import * as Location from 'expo-location';

import { readRiderFix } from '../location/current-pin';
import { startDutyBackground, stopDutyBackground } from './background';
import { dutyTaskName, refreshDuty, rememberDutyToken, setDutyStop } from './task';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  ActivityType: { AutomotiveNavigation: 2 },
  requestForegroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(),
}));

jest.mock('../location/current-pin', () => ({
  readRiderFix: jest.fn(async () => null),
}));

jest.mock('./task', () => ({
  dutyTaskName: 'medmate-rider-duty',
  refreshDuty: jest.fn(async () => undefined),
  rememberDutyToken: jest.fn(),
  setDutyStop: jest.fn(),
}));

const location = jest.mocked(Location);

describe('duty background', () => {
  beforeEach(() => {
    location.requestForegroundPermissionsAsync.mockReset();
    location.requestBackgroundPermissionsAsync.mockReset();
    location.startLocationUpdatesAsync.mockReset();
    location.stopLocationUpdatesAsync.mockReset();
    location.hasStartedLocationUpdatesAsync.mockReset();
    location.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    location.requestBackgroundPermissionsAsync.mockResolvedValue({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    location.startLocationUpdatesAsync.mockResolvedValue(undefined);
    location.stopLocationUpdatesAsync.mockResolvedValue(undefined);
    location.hasStartedLocationUpdatesAsync.mockResolvedValue(false);
    jest.mocked(readRiderFix).mockReset();
    jest.mocked(readRiderFix).mockResolvedValue(null);
    jest.mocked(refreshDuty).mockClear();
    jest.mocked(rememberDutyToken).mockClear();
  });

  it('starts the foreground service and sends the current fix', async () => {
    jest.mocked(readRiderFix).mockResolvedValue({
      latitude: 12.9,
      longitude: 77.6,
      accuracy: 4,
      speed: 2,
      heading: 15,
    });
    await expect(startDutyBackground('token')).resolves.toBe(true);
    expect(location.startLocationUpdatesAsync).toHaveBeenCalledWith(
      dutyTaskName,
      expect.objectContaining({
        accuracy: Location.Accuracy.Balanced,
        mayShowUserSettingsDialog: false,
        showsBackgroundLocationIndicator: true,
        activityType: Location.ActivityType.AutomotiveNavigation,
        foregroundService: {
          notificationTitle: 'You are online',
          notificationBody: 'MedMate is sharing your location and looking for orders.',
          notificationColor: brand.forest,
          killServiceOnDestroy: false,
        },
      }),
    );
    expect(rememberDutyToken).toHaveBeenCalledWith('token');
    expect(refreshDuty).toHaveBeenCalledWith([
      { coords: { latitude: 12.9, longitude: 77.6, accuracy: 4, speed: 2, heading: 15 } },
    ]);
    expect(setDutyStop).toHaveBeenCalledWith(expect.any(Function));
  });

  it('polls without a fix when the phone has no position yet', async () => {
    await expect(startDutyBackground('token')).resolves.toBe(true);
    expect(refreshDuty).toHaveBeenCalledWith([]);
  });

  it('stays on the in-app loops when location permission is missing', async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'denied',
    } as Location.LocationPermissionResponse);
    await expect(startDutyBackground('token')).resolves.toBe(false);
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
    expect(location.startLocationUpdatesAsync).not.toHaveBeenCalled();

    location.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    location.requestBackgroundPermissionsAsync.mockResolvedValue({
      status: 'denied',
    } as Location.LocationPermissionResponse);
    await expect(startDutyBackground('token')).resolves.toBe(false);
    expect(location.startLocationUpdatesAsync).not.toHaveBeenCalled();
  });

  it('stops the service when starting updates fails', async () => {
    location.startLocationUpdatesAsync.mockRejectedValue(new Error('native'));
    await expect(startDutyBackground('token')).resolves.toBe(false);
    expect(rememberDutyToken).toHaveBeenCalledWith(null);

    location.startLocationUpdatesAsync.mockResolvedValue(undefined);
    jest.mocked(readRiderFix).mockRejectedValue(new Error('gps'));
    await expect(startDutyBackground('token')).resolves.toBe(false);
  });

  it('stops location updates only while they are running', async () => {
    const stop = jest.mocked(setDutyStop).mock.calls[0]?.[0];
    await stop?.();
    expect(location.stopLocationUpdatesAsync).not.toHaveBeenCalled();

    location.hasStartedLocationUpdatesAsync.mockResolvedValue(true);
    await stopDutyBackground();
    expect(location.stopLocationUpdatesAsync).toHaveBeenCalledWith(dutyTaskName);

    location.stopLocationUpdatesAsync.mockRejectedValue(new Error('stop'));
    await expect(stopDutyBackground()).resolves.toBeUndefined();

    location.hasStartedLocationUpdatesAsync.mockRejectedValue(new Error('query'));
    await expect(stopDutyBackground()).resolves.toBeUndefined();
  });
});
