import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

import type { PickedFile } from '../types/prescription';

export async function takePrescriptionPhoto(): Promise<PickedFile | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (permission.status !== 'granted') return null;
  const shot = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsEditing: false,
  });
  if (shot.canceled || shot.assets.length === 0) return null;
  const asset = shot.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName ?? 'prescription.jpg',
    type: 'image/jpeg',
    size: asset.fileSize ?? 0,
  };
}

export async function pickPrescriptionDocument(): Promise<PickedFile | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (picked.canceled || picked.assets.length === 0) return null;
  const asset = picked.assets[0];
  return {
    uri: asset.uri,
    name: asset.name,
    type: asset.mimeType ?? 'application/octet-stream',
    size: asset.size ?? 0,
  };
}

export async function shareSavedFile(
  name: string,
  bytes: ArrayBuffer,
  contentType: string,
): Promise<void> {
  const base = FileSystem.cacheDirectory;
  if (base === null) throw new Error('File could not be saved');
  const path = `${base}${name}`;
  await FileSystem.writeAsStringAsync(path, bufferToBase64(bytes), { encoding: 'base64' });
  if (!(await Sharing.isAvailableAsync())) throw new Error('File could not be opened');
  await Sharing.shareAsync(path, { mimeType: contentType, UTI: contentType });
}

export function bufferToBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let text = '';
  for (const byte of view) text += String.fromCharCode(byte);
  return globalThis.btoa(text);
}
