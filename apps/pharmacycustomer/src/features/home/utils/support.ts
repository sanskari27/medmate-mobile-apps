import type { SupportStatus } from '../types/support';

export const customerIssueCategories = [
  'Orders',
  'Delivery',
  'Prescriptions',
  'Payments',
  'Account',
  'Other',
] as const;

export function supportStatusLabel(status: SupportStatus): string {
  if (status === 'waiting') return 'Waiting for support';
  if (status === 'open') return 'Open';
  return 'Resolved';
}

export function supportAssignee(name: string | null): string | null {
  if (!name) return null;
  return `Picked up by ${name}`;
}

export function appendMessage<T extends { messages?: { id: string }[] }>(
  current: T | null,
  message: { id: string },
): T | null {
  if (!current) return null;
  return { ...current, messages: [...(current.messages ?? []), message] };
}

export function supportInitial(subject: string): string {
  const letter = subject.trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
}

export function supportClock(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!match) return '';
  const hours = Number(match[4]);
  const hour = hours % 12 || 12;
  return `${hour}:${match[5]} ${hours < 12 ? 'am' : 'pm'}`;
}

export function supportPhotoSource(
  uri: string,
  token: string | null,
  apiBase: string,
): { uri: string; headers?: { Authorization: string } } {
  if (!token || !uri.startsWith(`${apiBase}/`)) return { uri };
  return { uri, headers: { Authorization: `Bearer ${token}` } };
}

export function supportTimeAgo(iso: string, now = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';
  const minutes = Math.max(0, Math.round((now - then) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}
