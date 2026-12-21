import { isRecord } from '../../../utils/record';
import type {
  MedicineRequestDetail,
  MedicineRequestSummary,
  RequestPrescription,
  RequestStatus,
  RequestTiming,
} from '../types/request';

const unread = 'Request could not be read';
const timings = new Set<RequestTiming>(['asap', 'scheduled']);
const prescriptions = new Set<RequestPrescription>(['required', 'not_required', 'unsure']);
const statuses = new Set<RequestStatus>(['pending', 'completed', 'rejected', 'cancelled']);

export function parseRequests(payload: unknown): MedicineRequestSummary[] {
  if (!isRecord(payload) || !Array.isArray(payload.requests)) throw new Error(unread);
  return payload.requests.map(parseSummary);
}

export function parseRequest(payload: unknown): MedicineRequestDetail {
  const summary = parseSummary(payload);
  const body = payload as Record<string, unknown>;
  return {
    ...summary,
    accountId: optionalText(body.accountId) ?? '',
    details: optionalText(body.details),
    prescriptionUploadId: optionalText(body.prescriptionUploadId),
    addressId: optionalText(body.addressId),
    addressLine: optionalText(body.addressLine) ?? '',
    phone: optionalText(body.phone) ?? summary.customerPhone,
    note: optionalText(body.note),
    rejectionReason: optionalText(body.rejectionReason),
  };
}

function parseSummary(payload: unknown): MedicineRequestSummary {
  if (!isRecord(payload)) throw new Error(unread);
  return {
    id: requiredText(payload.id),
    customerPhone: requiredText(payload.customerPhone),
    name: requiredText(payload.name),
    qty: whole(payload.qty),
    prescription: choice(payload.prescription, prescriptions),
    timing: choice(payload.timing, timings),
    neededAt: optionalText(payload.neededAt),
    status: choice(payload.status, statuses),
    createdAt: requiredText(payload.createdAt),
    reviewedAt: optionalText(payload.reviewedAt),
  };
}

function choice<T extends string>(value: unknown, allowed: Set<T>): T {
  if (typeof value !== 'string' || !allowed.has(value as T)) throw new Error(unread);
  return value as T;
}

function whole(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error(unread);
  return value;
}

function requiredText(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(unread);
  return value;
}

function optionalText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new Error(unread);
  return value;
}
