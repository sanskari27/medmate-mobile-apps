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

export type TrackingEnd = 'delivered' | 'cancelled' | 'expired';

const pollMinSeconds = 7;
const pollSpanSeconds = 5;

/** Whole seconds from 7 through 12, so open tracking screens do not refetch together. */
export function trackingPollDelayMs(random: () => number = Math.random): number {
  const picked = Math.floor(random() * (pollSpanSeconds + 1));
  const seconds = pollMinSeconds + (picked < 0 || picked > pollSpanSeconds ? 0 : picked);
  return seconds * 1000;
}

export function trackingEnd(status: string): TrackingEnd | null {
  if (status === 'DELIVERED') return 'delivered';
  if (status === 'CANCELLED') return 'cancelled';
  if (status === 'EXPIRED') return 'expired';
  return null;
}

export function parseTrackingSnapshot(value: unknown): TrackingSnapshot {
  if (!isRecord(value)) throw new Error('Tracking was not readable');
  if (isRecord(value.order) && typeof value.order.status === 'string') {
    const rider = isRecord(value.rider) ? value.rider : null;
    return {
      status: value.order.status,
      latitude: rider === null ? null : readNumber(rider.latitude),
      longitude: rider === null ? null : readNumber(rider.longitude),
      distanceMeters: null,
      durationSeconds: null,
    };
  }
  if (typeof value.status !== 'string') throw new Error('Tracking was not readable');
  return {
    status: value.status,
    latitude: readNumber(value.latitude),
    longitude: readNumber(value.longitude),
    distanceMeters: readNumber(value.distanceMeters),
    durationSeconds: readNumber(value.durationSeconds),
  };
}

export function pollOrderTrack(input: {
  read: () => Promise<TrackingSnapshot>;
  onSnapshot: (snapshot: TrackingSnapshot) => void;
  sleep?: (ms: number) => Promise<void>;
  delay?: () => number;
}): () => void {
  let stopped = false;
  let cancelWait = (): void => undefined;
  const delay = input.delay ?? (() => trackingPollDelayMs());
  const stop = () => {
    stopped = true;
    cancelWait();
  };
  void loop();
  return stop;

  async function loop(): Promise<void> {
    while (!stopped) {
      try {
        const snapshot = await input.read();
        if (stopped) return;
        input.onSnapshot(snapshot);
        if (trackingEnd(snapshot.status)) return;
      } catch {
        if (stopped) return;
      }
      if (stopped) return;
      if (input.sleep) {
        await input.sleep(delay());
        continue;
      }
      const wait = waitUntil(delay());
      cancelWait = wait.cancel;
      await wait.promise;
    }
  }
}

function waitUntil(ms: number): { promise: Promise<void>; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout>;
  const promise = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  return {
    promise,
    cancel: () => {
      clearTimeout(timer);
    },
  };
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export type TrackingApi = {
  snapshot: (token: string, orderId: string) => Promise<TrackingSnapshot>;
  follow: (
    token: string,
    orderId: string,
    onSnapshot: (snapshot: TrackingSnapshot) => void,
  ) => () => void;
};

export function createTrackingApi(baseUrl: string, fetchImpl?: typeof fetch): TrackingApi {
  const snapshot = async (token: string, orderId: string) =>
    parseTrackingSnapshot(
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
  return {
    snapshot,
    follow(token, orderId, onSnapshot) {
      return pollOrderTrack({
        read: () => snapshot(token, orderId),
        onSnapshot,
      });
    },
  };
}
