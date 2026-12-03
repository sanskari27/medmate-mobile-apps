import * as ImagePicker from 'expo-image-picker';

import { takeSelfie } from './selfie';

jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

describe('takeSelfie', () => {
  it('returns a front-camera photo, or nothing when the camera is unavailable', async () => {
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'denied' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({ canceled: false, assets: [] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [undefined] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://selfie.jpg', fileName: null }],
    } as never);
    await expect(takeSelfie()).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://named.jpg', fileName: 'named.jpg' }],
    } as never);
    await expect(takeSelfie()).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://named.jpg', name: 'named.jpg', type: 'image/jpeg' },
    });

    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockRejectedValueOnce(new Error('camera'));
    await expect(takeSelfie()).resolves.toEqual({ kind: 'denied' });
  });
});
