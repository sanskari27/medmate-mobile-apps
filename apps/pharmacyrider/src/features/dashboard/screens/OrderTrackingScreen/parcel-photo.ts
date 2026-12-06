import * as ImagePicker from 'expo-image-picker';

export type ParcelPhoto =
  { kind: 'denied' } | { kind: 'cancelled' } | { kind: 'photo'; uri: string; base64: string };

export async function takeParcelPhoto(): Promise<ParcelPhoto> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    const shot = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: false,
      base64: true,
      cameraType: ImagePicker.CameraType.back,
    });
    if (shot.canceled || shot.assets.length === 0) return { kind: 'cancelled' };
    const asset = shot.assets[0];
    const base64 = asset?.base64?.replace(/\s/g, '') ?? '';
    if (!asset?.uri || !base64) return { kind: 'cancelled' };
    return { kind: 'photo', uri: asset.uri, base64 };
  } catch {
    return { kind: 'denied' };
  }
}
