import * as ImagePicker from 'expo-image-picker';

import type { SelfieFile } from '../types/profile';

export type SelfieShot =
  | { kind: 'denied' }
  | { kind: 'cancelled' }
  | { kind: 'photo'; file: SelfieFile };

export async function takeSelfie(): Promise<SelfieShot> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    const shot = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: false,
      cameraType: ImagePicker.CameraType.front,
    });
    if (shot.canceled || shot.assets.length === 0) return { kind: 'cancelled' };
    const asset = shot.assets[0];
    if (!asset) return { kind: 'cancelled' };
    return {
      kind: 'photo',
      file: { uri: asset.uri, name: asset.fileName ?? 'selfie.jpg', type: 'image/jpeg' },
    };
  } catch {
    return { kind: 'denied' };
  }
}
