import { isRecord } from '../../../utils/record';
import type { UploadDetail, UploadLine, UploadStatus, UploadSummary } from '../types/prescription';

const unread = 'Prescription could not be read';

const statuses = new Set<UploadStatus>(['pending', 'approved', 'rejected']);

export function parseUploads(payload: unknown): UploadSummary[] {
  if (!isRecord(payload) || !Array.isArray(payload.uploads)) throw new Error(unread);
  return payload.uploads.map(parseSummary);
}

export function parseUpload(payload: unknown): UploadDetail {
  const summary = parseSummary(payload);
  if (!isRecord(payload) || !Array.isArray(payload.lines)) throw new Error(unread);
  return {
    ...summary,
    accountId: requiredText(payload.accountId),
    rejectionReason: optionalText(payload.rejectionReason),
    lines: payload.lines.map(parseLine),
  };
}

function parseSummary(payload: unknown): UploadSummary {
  if (!isRecord(payload)) throw new Error(unread);
  const status = payload.status;
  if (typeof status !== 'string' || !statuses.has(status as UploadStatus)) throw new Error(unread);
  return {
    id: requiredText(payload.id),
    customerPhone: requiredText(payload.customerPhone),
    fileName: requiredText(payload.fileName),
    contentType: requiredText(payload.contentType),
    status: status as UploadStatus,
    createdAt: requiredText(payload.createdAt),
    reviewedAt: optionalText(payload.reviewedAt),
  };
}

function parseLine(payload: unknown): UploadLine {
  if (!isRecord(payload) || typeof payload.qty !== 'number' || !Number.isInteger(payload.qty)) {
    throw new Error(unread);
  }
  return {
    productId: requiredText(payload.productId),
    name: requiredText(payload.name),
    qty: payload.qty,
  };
}

function requiredText(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(unread);
  return value;
}

function optionalText(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(unread);
  return value;
}
