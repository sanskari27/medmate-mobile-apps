import * as ImagePicker from 'expo-image-picker';

import { takeParcelPhoto } from './parcel-photo';

jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

describe('takeParcelPhoto', () => {
  it('returns a back-camera photo, or nothing when the camera is unavailable', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'denied' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [] } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [undefined] } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: '' }],
    } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://parcel.jpg' }],
    } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://parcel.jpg', base64: ' \n ' }],
    } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://parcel.jpg', base64: 'AQ\nID' }],
    } as never);
    await expect(takeParcelPhoto()).resolves.toEqual({
      kind: 'photo',
      uri: 'file://parcel.jpg',
      base64: 'AQID',
    });
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: false,
      base64: true,
      cameraType: 'back',
    });

    jest.mocked(ImagePicker.launchCameraAsync).mockRejectedValueOnce(new Error('camera'));
    await expect(takeParcelPhoto()).resolves.toEqual({ kind: 'denied' });
  });
});
