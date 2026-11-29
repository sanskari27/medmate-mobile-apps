import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

import {
  bufferToBase64,
  pickPrescriptionDocument,
  shareSavedFile,
  takePrescriptionPhoto,
} from './capture';

describe('prescription capture', () => {
  it('encodes bytes', () => {
    expect(bufferToBase64(new Uint8Array([65]).buffer)).toBe('QQ==');
    expect(bufferToBase64(new ArrayBuffer(0))).toBe('');
  });

  it('returns a jpeg from the camera and nothing when cancelled or denied', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ status: 'denied' } as never);
    await expect(takePrescriptionPhoto()).resolves.toBeNull();
    jest
      .mocked(ImagePicker.launchCameraAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(takePrescriptionPhoto()).resolves.toBeNull();
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://shot', fileName: null, fileSize: undefined }],
    } as never);
    await expect(takePrescriptionPhoto()).resolves.toEqual({
      uri: 'file://shot',
      name: 'prescription.jpg',
      type: 'image/jpeg',
      size: 0,
    });
  });

  it('returns a document and nothing when the picker is cancelled', async () => {
    jest
      .mocked(DocumentPicker.getDocumentAsync)
      .mockResolvedValueOnce({ canceled: true, assets: [] } as never);
    await expect(pickPrescriptionDocument()).resolves.toBeNull();
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://rx', name: 'rx.pdf', mimeType: null, size: undefined }],
    } as never);
    await expect(pickPrescriptionDocument()).resolves.toEqual({
      uri: 'file://rx',
      name: 'rx.pdf',
      type: 'application/octet-stream',
      size: 0,
    });
  });

  it('writes a file and opens it, and reports when that is not possible', async () => {
    await shareSavedFile('rx.pdf', new Uint8Array([65]).buffer, 'application/pdf');
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
    expect(Sharing.shareAsync).toHaveBeenCalled();
    const directory = FileSystem.cacheDirectory;
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: null, configurable: true });
    await expect(shareSavedFile('rx.pdf', new ArrayBuffer(0), 'application/pdf')).rejects.toThrow(
      'File could not be saved',
    );
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: directory, configurable: true });
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
    await expect(shareSavedFile('rx.pdf', new ArrayBuffer(0), 'application/pdf')).rejects.toThrow(
      'File could not be opened',
    );
  });
});
