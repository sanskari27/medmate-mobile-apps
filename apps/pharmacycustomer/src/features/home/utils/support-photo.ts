import * as ImagePicker from 'expo-image-picker';

import type { SupportPhoto } from '../types/support';

export type PhotoPick =
  { kind: 'photo'; photo: SupportPhoto } | { kind: 'cancelled' } | { kind: 'denied' };

export async function pickSupportPhoto(source: 'library' | 'camera'): Promise<PhotoPick> {
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.status !== 'granted') return { kind: 'denied' };
      return fromShot(
        await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          allowsEditing: false,
          cameraType: ImagePicker.CameraType.back,
        }),
        'photo.jpg',
      );
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    return fromShot(
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: false,
      }),
      'photo.jpg',
    );
  } catch {
    return { kind: 'denied' };
  }
}

function fromShot(shot: ImagePicker.ImagePickerResult, fallback: string): PhotoPick {
  if (shot.canceled || shot.assets.length === 0) return { kind: 'cancelled' };
  const asset = shot.assets[0];
  if (!asset?.uri) return { kind: 'cancelled' };
  const type = asset.mimeType?.startsWith('image/') ? asset.mimeType : 'image/jpeg';
  const name = asset.fileName?.trim() ? asset.fileName : fallback;
  return { kind: 'photo', photo: { uri: asset.uri, name, type } };
}
