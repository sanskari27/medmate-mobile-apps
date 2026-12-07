import { brand } from '@medmate/theme';
import * as Location from 'expo-location';

import { readRiderFix } from '../location/current-pin';
import { dismissOfferOverlay, promptOfferOverlay } from '../ride-offer/overlay';
import { dutyTaskName, refreshDuty, rememberDutyToken, setDutyStop, type DutyFix } from './task';

export { subscribeDutyOffline } from './task';

export const dutyNotificationTitle = 'You are online';

export const dutyNotificationBody = 'MedMate is sharing your location and looking for orders.';

const updateOptions: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 10_000,
  distanceInterval: 0,
  deferredUpdatesInterval: 10_000,
  mayShowUserSettingsDialog: false,
  showsBackgroundLocationIndicator: true,
  pausesUpdatesAutomatically: false,
  activityType: Location.ActivityType.AutomotiveNavigation,
  foregroundService: {
    notificationTitle: dutyNotificationTitle,
    notificationBody: dutyNotificationBody,
    notificationColor: brand.forest,
    killServiceOnDestroy: false,
  },
};

export async function startDutyBackground(accessToken: string): Promise<boolean> {
  try {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== 'granted') {
      await stopDutyBackground();
      return false;
    }
    const background = await Location.requestBackgroundPermissionsAsync();
    if (background.status !== 'granted') {
      await stopDutyBackground();
      return false;
    }
    rememberDutyToken(accessToken);
    await Location.startLocationUpdatesAsync(dutyTaskName, updateOptions);
    const fix = await readRiderFix();
    await refreshDuty(fix ? [dutyFix(fix)] : []);
    void promptOfferOverlay();
    return true;
  } catch {
    await stopDutyBackground();
    return false;
  }
}

export async function stopDutyBackground(): Promise<void> {
  rememberDutyToken(null);
  void dismissOfferOverlay();
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(dutyTaskName);
    if (!started) return;
    await Location.stopLocationUpdatesAsync(dutyTaskName);
  } catch {
    return;
  }
}

function dutyFix(fix: {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
}): DutyFix {
  return { coords: fix };
}

setDutyStop(stopDutyBackground);
