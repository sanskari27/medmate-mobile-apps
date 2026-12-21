import { isRecord } from '../../../utils/record';
import type { SupportCase, SupportMessage, SupportPage, SupportStatus } from '../types/support';

const unread = 'Support could not be read';
const statuses = new Set<SupportStatus>(['waiting', 'open', 'resolved']);

export function parseCasePage(payload: unknown): SupportPage {
  if (!isRecord(payload) || !Array.isArray(payload.cases)) throw new Error(unread);
  if (!whole(payload.page) || !whole(payload.size) || !whole(payload.total))
    throw new Error(unread);
  return {
    cases: payload.cases.map(parseCase),
    page: payload.page,
    size: payload.size,
    total: payload.total,
  };
}

export function parseCase(payload: unknown): SupportCase {
  if (!isRecord(payload)) throw new Error(unread);
  const status = payload.status;
  if (typeof status !== 'string' || !statuses.has(status as SupportStatus)) throw new Error(unread);
  const item: SupportCase = {
    id: required(payload.id),
    ticketNumber: required(payload.ticketNumber),
    subject: required(payload.subject),
    category: required(payload.category),
    status: status as SupportStatus,
    assigneeName: nullable(payload.assigneeName),
    createdAt: required(payload.createdAt),
    resolvedAt: nullable(payload.resolvedAt),
  };
  if (payload.messages !== undefined) item.messages = parseMessages(payload.messages);
  return item;
}

export function parseMessage(payload: unknown): SupportMessage {
  if (!isRecord(payload)) throw new Error(unread);
  const direct = image(payload.imageUrl);
  const imageUrl =
    direct ??
    (payload.hasImage === true && typeof payload.id === 'string' && payload.id
      ? `/api/v1/support/messages/${payload.id}/image`
      : null);
  return {
    id: required(payload.id),
    authorId: required(payload.authorId),
    authorName: text(payload.authorName),
    body: messageBody(payload.body, imageUrl),
    imageUrl,
    createdAt: required(payload.createdAt),
  };
}

function parseMessages(payload: unknown): SupportMessage[] {
  if (!Array.isArray(payload)) throw new Error(unread);
  return payload.map(parseMessage);
}

function whole(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error(unread);
  return value;
}

function required(value: unknown): string {
  const item = text(value);
  if (!item) throw new Error(unread);
  return item;
}

function messageBody(value: unknown, imageUrl: string | null): string {
  if (typeof value !== 'string') throw new Error(unread);
  if (!value && !imageUrl) throw new Error(unread);
  return value;
}

function image(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new Error(unread);
  return value;
}

function nullable(value: unknown): string | null {
  if (value === null) return null;
  return text(value);
}
