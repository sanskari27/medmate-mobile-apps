import { bufferToBase64 } from './capture';
import { prescriptionFileType } from './file';
import type { PickedFile } from '../types/prescription';

export function isPdf(file: PickedFile): boolean {
  return prescriptionFileType(file.name, file.type) === 'application/pdf';
}

export function fileNameForPatient(name: string, patient: string): string {
  const prefix = `${patient} - `;
  const room = Math.max(1, 120 - prefix.length);
  const trimmed = name.length > room ? name.slice(name.length - room) : name;
  return `${prefix}${trimmed}`;
}

export function pdfBase64(bytes: Uint8Array): string {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return bufferToBase64(copy.buffer);
}
