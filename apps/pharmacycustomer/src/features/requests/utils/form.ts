import { isIndianMobile, toE164 } from '../../../utils/phone';
import type { MedicineRequestDraft } from '../types/request';

export type RequestField = 'name' | 'details' | 'qty' | 'neededAt' | 'addressId' | 'phone' | 'note';

export function requestFieldErrors(
  draft: MedicineRequestDraft,
  now: Date,
): Partial<Record<RequestField, string>> {
  const errors: Partial<Record<RequestField, string>> = {};
  if (draft.name.trim().length === 0) errors.name = 'Enter the medicine name';
  else if (draft.name.trim().length > 120) errors.name = 'Medicine name is too long';
  if (draft.details.trim().length > 240) errors.details = 'Strength or pack details are too long';
  if (!Number.isInteger(draft.qty) || draft.qty < 1 || draft.qty > 99) {
    errors.qty = 'Quantity must be from 1 to 99';
  }
  if (draft.timing === 'scheduled') {
    if (draft.neededAt === null) errors.neededAt = 'Choose a delivery time';
    else if (new Date(draft.neededAt).getTime() <= now.getTime()) {
      errors.neededAt = 'Choose a later delivery time';
    }
  }
  if (draft.addressId.length === 0) errors.addressId = 'Choose a delivery address';
  if (!isIndianMobile(draft.phone)) errors.phone = 'Enter an Indian mobile number';
  if (draft.note.trim().length > 500) errors.note = 'Note is too long';
  return errors;
}

export function requestProblem(draft: MedicineRequestDraft, now: Date): string | null {
  const errors = requestFieldErrors(draft, now);
  return (
    errors.name ??
    errors.details ??
    errors.qty ??
    errors.neededAt ??
    errors.addressId ??
    errors.phone ??
    errors.note ??
    null
  );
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
