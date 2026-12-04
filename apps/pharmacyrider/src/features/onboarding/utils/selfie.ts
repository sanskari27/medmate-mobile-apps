import * as ImagePicker from 'expo-image-picker';

import type { SelfieFile } from '../types/profile';

export type SelfieShot =
  | { kind: 'denied' }
  | { kind: 'cancelled' }
  | { kind: 'photo'; file: SelfieFile };

export type DocumentSource = 'camera' | 'library';

export async function takeSelfie(): Promise<SelfieShot> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    return fromResult(
      await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.front,
      }),
      'selfie.jpg',
    );
  } catch {
    return { kind: 'denied' };
  }
}

export async function takeDocument(source: DocumentSource): Promise<SelfieShot> {
  try {
    if (source === 'library') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') return { kind: 'denied' };
      return fromResult(
        await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 }),
        'document.jpg',
      );
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    return fromResult(
      await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.back,
      }),
      'document.jpg',
    );
  } catch {
    return { kind: 'denied' };
  }
}

function fromResult(shot: ImagePicker.ImagePickerResult, fallbackName: string): SelfieShot {
  if (shot.canceled || shot.assets.length === 0) return { kind: 'cancelled' };
  const asset = shot.assets[0];
  if (!asset) return { kind: 'cancelled' };
  return {
    kind: 'photo',
    file: {
      uri: asset.uri,
      name: asset.fileName ?? fallbackName,
      type: asset.mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
    },
  };
}
