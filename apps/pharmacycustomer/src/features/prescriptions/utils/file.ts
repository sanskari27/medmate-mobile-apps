export const maxPrescriptionBytes = 6 * 1024 * 1024;

const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

export function prescriptionFileProblem(name: string, type: string, size: number): string | null {
  const normalized = type.toLowerCase().split(';')[0].trim();
  if (normalized === 'image/heic' || name.toLowerCase().endsWith('.heic')) {
    return 'Save the photo as JPEG. HEIC is not accepted';
  }
  if (!allowed.has(normalized)) return 'Prescription must be a PDF or image';
  if (size > maxPrescriptionBytes) return 'Prescription file is too large';
  return null;
}
