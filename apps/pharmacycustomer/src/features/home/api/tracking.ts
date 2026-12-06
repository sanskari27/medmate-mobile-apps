import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { isRecord } from '../../../utils/record';

export type TrackingSnapshot = {
  status: string;
  latitude: number | null;
  longitude: number | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
};

export type TrackingFix = {
  latitude: number;
  longitude: number;
  distanceMeters: number | null;
  durationSeconds: number | null;
};

export type TrackingEnd = 'delivered' | 'cancelled' | 'expired';

export type TrackSocket = {
  send: (data: string) => void;
  close: () => void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
};

export function trackSocketUrl(baseUrl: string): string {
  const root = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  if (root.startsWith('https://')) return `wss://${root.slice('https://'.length)}/orders/track`;
  if (root.startsWith('http://')) return `ws://${root.slice('http://'.length)}/orders/track`;
  return `ws://${root}/orders/track`;
}

export function parseTrackingSnapshot(value: unknown): TrackingSnapshot {
  if (!isRecord(value) || typeof value.status !== 'string') {
    throw new Error('Tracking was not readable');
  }
  return {
    status: value.status,
    latitude: readNumber(value.latitude),
    longitude: readNumber(value.longitude),
    distanceMeters: readNumber(value.distanceMeters),
    durationSeconds: readNumber(value.durationSeconds),
  };
}

export function parseTrackMessage(
  raw: string,
):
  | { type: 'ready' }
  | { type: 'fix'; fix: TrackingFix }
  | { type: 'status'; status: string }
  | { type: 'end'; end: TrackingEnd }
  | { type: 'ignore' } {
  let body: unknown;
  try {
    body = JSON.parse(raw) as unknown;
  } catch {
    return { type: 'ignore' };
  }
  if (!isRecord(body) || typeof body.type !== 'string') return { type: 'ignore' };
  if (body.type === 'ready') return { type: 'ready' };
  if (body.type === 'status' && typeof body.status === 'string' && body.status) {
    return { type: 'status', status: body.status };
  }
  if (body.type === 'delivered' || body.type === 'cancelled' || body.type === 'expired') {
    return { type: 'end', end: body.type };
  }
  if (body.type !== 'fix') return { type: 'ignore' };
  const latitude = readNumber(body.latitude);
  const longitude = readNumber(body.longitude);
  if (latitude == null || longitude == null) return { type: 'ignore' };
  return {
    type: 'fix',
    fix: {
      latitude,
      longitude,
      distanceMeters: readNumber(body.distanceMeters),
      durationSeconds: readNumber(body.durationSeconds),
    },
  };
}

export function watchOrderTrack(input: {
  url: string;
  token: string;
  orderId: string;
  onFix: (fix: TrackingFix) => void;
  onEnd: (end: TrackingEnd) => void;
  onStatus?: (status: string) => void;
  open?: (url: string) => TrackSocket;
}): () => void {
  const open = input.open ?? defaultSocket;
  let socket: TrackSocket;
  try {
    socket = open(input.url);
  } catch {
    return () => undefined;
  }
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try {
      socket.close();
    } catch {
      return;
    }
  };
  socket.onopen = () => {
    socket.send(JSON.stringify({ type: 'auth', accessToken: input.token }));
  };
  socket.onmessage = (event) => {
    const message = parseTrackMessage(String(event.data));
    if (message.type === 'ready') {
      socket.send(JSON.stringify({ type: 'subscribe', orderId: input.orderId }));
      return;
    }
    if (message.type === 'fix') input.onFix(message.fix);
    if (message.type === 'status') input.onStatus?.(message.status);
    if (message.type === 'end') {
      input.onEnd(message.end);
      stop();
    }
  };
  socket.onerror = () => undefined;
  socket.onclose = () => undefined;
  return stop;
}

function defaultSocket(url: string): TrackSocket {
  if (typeof WebSocket === 'undefined') {
    throw new Error('WebSocket is unavailable');
  }
  return new WebSocket(url) as unknown as TrackSocket;
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export type TrackingApi = {
  snapshot: (token: string, orderId: string) => Promise<TrackingSnapshot>;
  watch: (
    token: string,
    orderId: string,
    onFix: (fix: TrackingFix) => void,
    onEnd: (end: TrackingEnd) => void,
    onStatus?: (status: string) => void,
  ) => () => void;
};

export function createTrackingApi(baseUrl: string, fetchImpl?: typeof fetch): TrackingApi {
  return {
    async snapshot(token, orderId) {
      return parseTrackingSnapshot(
        await requestJson(
          baseUrl,
          {
            method: 'GET',
            path: `/api/v1/orders/${encodeURIComponent(orderId)}/tracking`,
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
    watch(token, orderId, onFix, onEnd, onStatus) {
      return watchOrderTrack({
        url: trackSocketUrl(baseUrl),
        token,
        orderId,
        onFix,
        onEnd,
        ...(onStatus ? { onStatus } : {}),
      });
    },
  };
}
