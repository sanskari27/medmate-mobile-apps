export const maxPrescriptionBytes = 6 * 1024 * 1024;

const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

export function prescriptionFileType(name: string, mime: string | null | undefined): string {
  const raw = (mime ?? '').toLowerCase().split(';')[0].trim();
  if (raw === 'image/jpg' || raw === 'image/pjpeg') return 'image/jpeg';
  if (raw.length > 0 && raw !== 'application/octet-stream') return raw;
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic')) return 'image/heic';
  return raw.length > 0 ? raw : 'application/octet-stream';
}

export function prescriptionFileProblem(name: string, type: string, size: number): string | null {
  const normalized = prescriptionFileType(name, type);
  if (normalized === 'image/heic' || name.toLowerCase().endsWith('.heic')) {
    return 'Save the photo as JPEG. HEIC is not accepted';
  }
  if (!allowed.has(normalized)) return 'Prescription must be a PDF or image';
  if (size > maxPrescriptionBytes) return 'Prescription file is too large';
  return null;
}
