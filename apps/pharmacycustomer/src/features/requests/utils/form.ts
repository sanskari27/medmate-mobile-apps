import { isIndianMobile, toE164 } from '../../../utils/phone';
import type { MedicineRequestDraft } from '../types/request';

export function requestProblem(draft: MedicineRequestDraft, now: Date): string | null {
  if (draft.name.trim().length === 0) return 'Enter the medicine name';
  if (draft.name.trim().length > 120) return 'Medicine name is too long';
  if (draft.details.trim().length > 240) return 'Strength or pack details are too long';
  if (!Number.isInteger(draft.qty) || draft.qty < 1 || draft.qty > 99)
    return 'Quantity must be from 1 to 99';
  if (draft.timing === 'scheduled') {
    if (draft.neededAt === null) return 'Choose a delivery time';
    if (new Date(draft.neededAt).getTime() <= now.getTime()) return 'Choose a later delivery time';
  }
  if (draft.addressId.length === 0) return 'Choose a delivery address';
  if (!isIndianMobile(draft.phone)) return 'Enter an Indian mobile number';
  if (draft.note.trim().length > 500) return 'Note is too long';
  return null;
}

export function requestBody(draft: MedicineRequestDraft): Record<string, unknown> {
  return {
    name: draft.name.trim(),
    details: draft.details.trim().length === 0 ? null : draft.details.trim(),
    qty: draft.qty,
    prescription: draft.prescription,
    prescriptionUploadId: draft.prescriptionUploadId,
    timing: draft.timing,
    neededAt: draft.timing === 'scheduled' ? draft.neededAt : null,
    addressId: draft.addressId,
    phone: toE164(draft.phone),
    note: draft.note.trim().length === 0 ? null : draft.note.trim(),
  };
}
