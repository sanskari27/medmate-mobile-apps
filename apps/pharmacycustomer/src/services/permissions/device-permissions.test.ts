import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Linking } from 'react-native';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const notifications = require('expo-notifications') as typeof import('expo-notifications');

import { applyPermissionChoice, readPermission } from './device-permissions';

const locationRead = jest.mocked(Location.getForegroundPermissionsAsync);
const locationAsk = jest.mocked(Location.requestForegroundPermissionsAsync);
const cameraRead = jest.mocked(ImagePicker.getCameraPermissionsAsync);
const cameraAsk = jest.mocked(ImagePicker.requestCameraPermissionsAsync);

describe('device permissions', () => {
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();

  it('reads each phone permission and asks when the phone will still show a prompt', async () => {
    locationRead.mockResolvedValueOnce({ status: 'granted', canAskAgain: true } as never);
    cameraRead.mockResolvedValueOnce({ status: 'denied' } as never);
    jest.mocked(notifications.getPermissionsAsync).mockResolvedValueOnce({
      status: 'undetermined',
      canAskAgain: true,
    } as never);

    await expect(readPermission('location')).resolves.toEqual({
      status: 'granted',
      canAskAgain: true,
      known: true,
    });
    await expect(readPermission('camera')).resolves.toEqual({
      status: 'denied',
      canAskAgain: true,
      known: true,
    });
    await expect(readPermission('notifications')).resolves.toEqual({
      status: 'undetermined',
      canAskAgain: true,
      known: true,
    });

    locationRead.mockRejectedValueOnce(new Error('missing'));
    await expect(readPermission('location')).resolves.toEqual({
      status: 'undetermined',
      canAskAgain: false,
      known: false,
    });

    const runtime = globalThis as { expo?: { modules?: Record<string, object> } };
    const installed = runtime.expo?.modules;
    runtime.expo = {
      ...runtime.expo,
      modules: {
        ExpoNotificationPermissionsModule: {},
      },
    };
    await expect(readPermission('notifications')).resolves.toEqual({
      status: 'undetermined',
      canAskAgain: false,
      known: false,
    });
    runtime.expo = { ...runtime.expo, modules: installed };

    locationAsk.mockResolvedValueOnce({ status: 'granted', canAskAgain: true } as never);
    await expect(applyPermissionChoice('location', undefined)).resolves.toEqual({
      status: 'granted',
      canAskAgain: true,
      known: true,
    });
    cameraAsk.mockResolvedValueOnce({ status: 'denied', canAskAgain: true } as never);
    await expect(
      applyPermissionChoice('camera', { status: 'undetermined', canAskAgain: true, known: true }),
    ).resolves.toEqual({
      status: 'denied',
      canAskAgain: true,
      known: true,
    });
    jest.mocked(notifications.requestPermissionsAsync).mockRejectedValueOnce(new Error('missing'));
    await expect(applyPermissionChoice('notifications', undefined)).resolves.toEqual({
      status: 'undetermined',
      canAskAgain: false,
      known: false,
    });
    jest
      .mocked(notifications.requestPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied', canAskAgain: false } as never);
    await expect(
      applyPermissionChoice('notifications', { status: 'denied', canAskAgain: true, known: true }),
    ).resolves.toEqual({
      status: 'denied',
      canAskAgain: false,
      known: true,
    });

    settings.mockRejectedValueOnce(new Error('no settings'));
    await expect(
      applyPermissionChoice('location', { status: 'granted', canAskAgain: true, known: true }),
    ).resolves.toEqual({
      status: 'granted',
      canAskAgain: true,
      known: true,
    });
    await expect(
      applyPermissionChoice('camera', { status: 'denied', canAskAgain: false, known: true }),
    ).resolves.toEqual({
      status: 'denied',
      canAskAgain: false,
      known: true,
    });
    expect(settings).toHaveBeenCalled();
  });
});
