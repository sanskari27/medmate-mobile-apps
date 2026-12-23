import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';

import type { PickedFile } from '../types/prescription';
import { prescriptionFileType } from './file';

export type PickResult =
  | { kind: 'file'; file: PickedFile }
  | { kind: 'files'; files: PickedFile[] }
  | { kind: 'cancelled' }
  | { kind: 'denied' };

export async function takePrescriptionPhoto(): Promise<PickResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.status !== 'granted') return { kind: 'denied' };
    const shot = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (shot.canceled || shot.assets.length === 0) return { kind: 'cancelled' };
    const asset = shot.assets[0];
    return {
      kind: 'file',
      file: {
        uri: asset.uri,
        name: asset.fileName ?? 'prescription.jpg',
        type: 'image/jpeg',
        size: asset.fileSize ?? 0,
      },
    };
  } catch {
    return { kind: 'denied' };
  }
}

export async function pickPrescriptionDocument(): Promise<PickResult> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'],
    copyToCacheDirectory: true,
    multiple: true,
  });
  if (picked.canceled || picked.assets.length === 0) return { kind: 'cancelled' };
  return {
    kind: 'files',
    files: picked.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.name,
      type: prescriptionFileType(asset.name, asset.mimeType),
      size: asset.size ?? 0,
    })),
  };
}

export async function writeCacheFile(
  name: string,
  bytes: ArrayBuffer | Uint8Array,
): Promise<string> {
  const base = FileSystem.cacheDirectory;
  if (base === null) throw new Error('File could not be saved');
  const path = `${base}${safeCacheName(name)}`;
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  await FileSystem.writeAsStringAsync(path, bufferToBase64(copy.buffer), { encoding: 'base64' });
  return path;
}

export async function readFileBytes(uri: string): Promise<Uint8Array> {
  const encoded = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  return base64ToBytes(encoded);
}

export function bufferToBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let text = '';
  for (const byte of view) text += String.fromCharCode(byte);
  return globalThis.btoa(text);
}

export function base64ToBytes(encoded: string): Uint8Array {
  const text = globalThis.atob(encoded);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
  return bytes;
}

function safeCacheName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]+/g, '_');
  return cleaned.length === 0 ? 'prescription' : cleaned;
}
