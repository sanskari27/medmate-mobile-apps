import * as ImagePicker from 'expo-image-picker';

import { pickSupportPhoto } from './support-photo';

jest.mock('expo-image-picker', () => ({
  CameraType: { back: 'back', front: 'front' },
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const cameraAsk = jest.mocked(ImagePicker.requestCameraPermissionsAsync);
const libraryAsk = jest.mocked(ImagePicker.requestMediaLibraryPermissionsAsync);
const camera = jest.mocked(ImagePicker.launchCameraAsync);
const library = jest.mocked(ImagePicker.launchImageLibraryAsync);

const granted = {
  status: ImagePicker.PermissionStatus.GRANTED,
  canAskAgain: true,
  expires: 'never',
  granted: true,
} as const;
const denied = {
  status: ImagePicker.PermissionStatus.DENIED,
  canAskAgain: false,
  expires: 'never',
  granted: false,
} as const;

describe('pickSupportPhoto', () => {
  it('reads a library photo and a camera photo', async () => {
    libraryAsk.mockResolvedValueOnce(granted);
    library.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file://a.png', mimeType: 'image/png', fileName: 'a.png', width: 1, height: 1 },
      ],
    });
    await expect(pickSupportPhoto('library')).resolves.toEqual({
      kind: 'photo',
      photo: { uri: 'file://a.png', name: 'a.png', type: 'image/png' },
    });

    cameraAsk.mockResolvedValueOnce(granted);
    camera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://b.jpg', width: 1, height: 1 }],
    });
    await expect(pickSupportPhoto('camera')).resolves.toEqual({
      kind: 'photo',
      photo: { uri: 'file://b.jpg', name: 'photo.jpg', type: 'image/jpeg' },
    });
    expect(camera).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: false,
      cameraType: 'back',
    });
  });

  it('fills a name and a jpeg type when the asset omits them', async () => {
    libraryAsk.mockResolvedValueOnce(granted);
    library.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file://c.jpg', mimeType: 'text/plain', fileName: '  ', width: 1, height: 1 },
      ],
    });
    await expect(pickSupportPhoto('library')).resolves.toEqual({
      kind: 'photo',
      photo: { uri: 'file://c.jpg', name: 'photo.jpg', type: 'image/jpeg' },
    });
  });

  it('stops when access is denied, the picker is cancelled, or the asset has no uri', async () => {
    libraryAsk.mockResolvedValueOnce(denied);
    await expect(pickSupportPhoto('library')).resolves.toEqual({ kind: 'denied' });

    cameraAsk.mockResolvedValueOnce(denied);
    await expect(pickSupportPhoto('camera')).resolves.toEqual({ kind: 'denied' });

    libraryAsk.mockResolvedValueOnce(granted);
    library.mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pickSupportPhoto('library')).resolves.toEqual({ kind: 'cancelled' });

    cameraAsk.mockResolvedValueOnce(granted);
    camera.mockResolvedValueOnce({ canceled: false, assets: [] });
    await expect(pickSupportPhoto('camera')).resolves.toEqual({ kind: 'cancelled' });

    libraryAsk.mockResolvedValueOnce(granted);
    library.mockResolvedValueOnce({ canceled: false, assets: [{ uri: '', width: 0, height: 0 }] });
    await expect(pickSupportPhoto('library')).resolves.toEqual({ kind: 'cancelled' });

    cameraAsk.mockRejectedValueOnce(new Error('camera'));
    await expect(pickSupportPhoto('camera')).resolves.toEqual({ kind: 'denied' });
  });
});
