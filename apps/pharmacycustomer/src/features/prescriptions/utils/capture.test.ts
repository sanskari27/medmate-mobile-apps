import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';

import {
  base64ToBytes,
  bufferToBase64,
  pickPrescriptionDocument,
  readFileBytes,
  takePrescriptionPhoto,
  writeCacheFile,
} from './capture';

describe('prescription capture', () => {
  it('encodes bytes', () => {
    expect(bufferToBase64(new Uint8Array([65]).buffer)).toBe('QQ==');
    expect(bufferToBase64(new ArrayBuffer(0))).toBe('');
    expect(Array.from(base64ToBytes('QQ=='))).toEqual([65]);
  });

  it('returns a jpeg from the camera and nothing when cancelled or denied', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takePrescriptionPhoto()).resolves.toEqual({ kind: 'denied' });
    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takePrescriptionPhoto()).resolves.toEqual({ kind: 'cancelled' });
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://shot', fileName: null, fileSize: undefined }],
    } as never);
    await expect(takePrescriptionPhoto()).resolves.toEqual({
      kind: 'file',
      file: {
        uri: 'file://shot',
        name: 'prescription.jpg',
        type: 'image/jpeg',
        size: 0,
      },
    });
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockRejectedValueOnce(new Error('camera'));
    await expect(takePrescriptionPhoto()).resolves.toEqual({ kind: 'denied' });
  });

  it('returns a document and nothing when the picker is cancelled', async () => {
    jest
      .mocked(DocumentPicker.getDocumentAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(pickPrescriptionDocument()).resolves.toEqual({ kind: 'cancelled' });
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://rx', name: 'rx.pdf', mimeType: null, size: undefined }],
    } as never);
    await expect(pickPrescriptionDocument()).resolves.toEqual({
      kind: 'files',
      files: [
        {
          uri: 'file://rx',
          name: 'rx.pdf',
          type: 'application/pdf',
          size: 0,
        },
      ],
    });
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file://a.jpg', name: 'a.jpg', mimeType: 'image/jpeg', size: 4 },
        { uri: 'file://b.pdf', name: 'b.pdf', mimeType: 'application/pdf', size: 5 },
      ],
    } as never);
    await expect(pickPrescriptionDocument()).resolves.toMatchObject({
      kind: 'files',
      files: [{ name: 'a.jpg' }, { name: 'b.pdf' }],
    });
  });

  it('writes and reads a cache file, and reports when that is not possible', async () => {
    await expect(writeCacheFile('You - rx.pdf', new Uint8Array([65]).buffer)).resolves.toBe(
      'file://cache/You_-_rx.pdf',
    );
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
    await expect(writeCacheFile('???', new Uint8Array([1]))).resolves.toBe('file://cache/_');
    await expect(writeCacheFile('', new Uint8Array([1]))).resolves.toBe(
      'file://cache/prescription',
    );
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValueOnce('QQ==');
    await expect(readFileBytes('file://cache/rx')).resolves.toEqual(new Uint8Array([65]));
    const directory = FileSystem.cacheDirectory;
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: null, configurable: true });
    await expect(writeCacheFile('rx.pdf', new ArrayBuffer(0))).rejects.toThrow(
      'File could not be saved',
    );
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: directory, configurable: true });
  });
});
