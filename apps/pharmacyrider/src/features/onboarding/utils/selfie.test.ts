import * as ImagePicker from 'expo-image-picker';

import { takeDocument, takeSelfie } from './selfie';

jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

describe('takeSelfie', () => {
  it('returns a front-camera photo, or nothing when the camera is unavailable', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'denied' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: false, assets: [undefined] } as never);
    await expect(takeSelfie()).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://selfie.jpg', fileName: null, mimeType: 'image/jpeg' }],
    } as never);
    await expect(takeSelfie()).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://named.jpg', fileName: 'named.jpg', mimeType: 'image/png' }],
    } as never);
    await expect(takeSelfie()).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://named.jpg', name: 'named.jpg', type: 'image/png' },
    });

    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockRejectedValueOnce(new Error('camera'));
    await expect(takeSelfie()).resolves.toEqual({ kind: 'denied' });
  });

  it('takes a document from the camera or the photo library', async () => {
    jest
      .mocked(ImagePicker.requestMediaLibraryPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takeDocument('library')).resolves.toEqual({ kind: 'denied' });

    jest
      .mocked(ImagePicker.launchImageLibraryAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takeDocument('library')).resolves.toEqual({ kind: 'cancelled' });

    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://library.jpg', fileName: null, mimeType: null }],
    } as never);
    await expect(takeDocument('library')).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://library.jpg', name: 'document.jpg', type: 'image/jpeg' },
    });

    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takeDocument('camera')).resolves.toEqual({ kind: 'denied' });

    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://card.jpg', fileName: 'card.jpg', mimeType: 'image/jpeg' }],
    } as never);
    await expect(takeDocument('camera')).resolves.toEqual({
      kind: 'photo',
      file: { uri: 'file://card.jpg', name: 'card.jpg', type: 'image/jpeg' },
    });

    jest.mocked(ImagePicker.launchImageLibraryAsync).mockRejectedValueOnce(new Error('library'));
    await expect(takeDocument('library')).resolves.toEqual({ kind: 'denied' });
  });
});
