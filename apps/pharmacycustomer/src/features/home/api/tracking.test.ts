import { orderTrackingDistance, orderTrackingEta } from '../utils/copy';
import {
  createTrackingApi,
  parseTrackingSnapshot,
  pollOrderTrack,
  trackingEnd,
  trackingPollDelayMs,
} from './tracking';

describe('order tracking', () => {
  it('reads a snapshot and spreads the next refetch across 7 to 12 seconds', () => {
    expect(
      parseTrackingSnapshot({
        order: { status: 'RIDER_ASSIGNED' },
        rider: { latitude: 12.98, longitude: 77.6, recordedAt: '2026-12-21T10:00:00Z' },
      }),
    ).toEqual({
      status: 'RIDER_ASSIGNED',
      latitude: 12.98,
      longitude: 77.6,
      distanceMeters: null,
      durationSeconds: null,
    });
    expect(parseTrackingSnapshot({ order: { status: 'RIDER_ON_THE_WAY' }, rider: null })).toEqual({
      status: 'RIDER_ON_THE_WAY',
      latitude: null,
      longitude: null,
      distanceMeters: null,
      durationSeconds: null,
    });
    expect(
      parseTrackingSnapshot({
        status: 'RIDER_ASSIGNED',
        latitude: 12.98,
        longitude: 77.6,
        distanceMeters: 800,
        durationSeconds: 240,
      }),
    ).toEqual({
      status: 'RIDER_ASSIGNED',
      latitude: 12.98,
      longitude: 77.6,
      distanceMeters: 800,
      durationSeconds: 240,
    });
    expect(() => parseTrackingSnapshot(null)).toThrow('Tracking was not readable');
    expect(() => parseTrackingSnapshot({ status: 1 })).toThrow('Tracking was not readable');
    expect(
      parseTrackingSnapshot({ status: 'RIDER_ON_THE_WAY', latitude: Number.NaN }).latitude,
    ).toBe(null);
    expect(trackingPollDelayMs(() => 0)).toBe(7000);
    expect(trackingPollDelayMs(() => 0.999)).toBe(12000);
    expect(trackingPollDelayMs(() => 1)).toBe(7000);
    expect(trackingPollDelayMs(() => -1)).toBe(7000);
    expect(trackingEnd('DELIVERED')).toBe('delivered');
    expect(trackingEnd('CANCELLED')).toBe('cancelled');
    expect(trackingEnd('EXPIRED')).toBe('expired');
    expect(trackingEnd('RIDER_ON_THE_WAY')).toBeNull();
    expect(orderTrackingDistance(null)).toBeNull();
    expect(orderTrackingDistance(-1)).toBeNull();
    expect(orderTrackingDistance(12.4)).toBe('12 m away');
    expect(orderTrackingDistance(1500)).toBe('1.5 km away');
    expect(orderTrackingEta(null)).toBeNull();
    expect(orderTrackingEta(-5)).toBeNull();
    expect(orderTrackingEta(0)).toBe('About 1 min away');
    expect(orderTrackingEta(90)).toBe('About 2 min away');
  });

  it('refetches until the order ends and ignores a read after stop', async () => {
    const waits: number[] = [];
    let releaseWait: (() => void) | undefined;
    const statuses = ['RIDER_ON_THE_WAY', 'RIDER_ARRIVED_CUSTOMER', 'DELIVERED'];
    const seen: string[] = [];
    const stop = pollOrderTrack({
      read: async () => ({
        status: statuses[seen.length] ?? 'DELIVERED',
        latitude: 12.1,
        longitude: 77.2,
        distanceMeters: 400,
        durationSeconds: 90,
      }),
      onSnapshot: (snapshot) => seen.push(snapshot.status),
      delay: () => 9000,
      sleep: (ms) => {
        waits.push(ms);
        return new Promise((resolve) => {
          releaseWait = () => resolve();
        });
      },
    });
    await flush();
    expect(seen).toEqual(['RIDER_ON_THE_WAY']);
    releaseWait?.();
    await flush();
    expect(seen).toEqual(['RIDER_ON_THE_WAY', 'RIDER_ARRIVED_CUSTOMER']);
    expect(waits).toEqual([9000, 9000]);
    stop();
    releaseWait?.();
    await flush();
    expect(seen).toEqual(['RIDER_ON_THE_WAY', 'RIDER_ARRIVED_CUSTOMER']);

    let finishRead: ((status: string) => void) | undefined;
    const late: string[] = [];
    const drop = pollOrderTrack({
      read: () =>
        new Promise((resolve) => {
          finishRead = (status) =>
            resolve({
              status,
              latitude: null,
              longitude: null,
              distanceMeters: null,
              durationSeconds: null,
            });
        }),
      onSnapshot: (snapshot) => late.push(snapshot.status),
      sleep: async () => undefined,
    });
    drop();
    finishRead?.('CANCELLED');
    await flush();
    expect(late).toEqual([]);

    const refused: string[] = [];
    let attempts = 0;
    const retry = pollOrderTrack({
      read: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error('offline');
        return {
          status: 'EXPIRED',
          latitude: null,
          longitude: null,
          distanceMeters: null,
          durationSeconds: null,
        };
      },
      onSnapshot: (snapshot) => refused.push(snapshot.status),
      delay: () => 7000,
      sleep: async () => undefined,
    });
    await flush();
    expect(refused).toEqual(['EXPIRED']);
    expect(attempts).toBe(2);
    retry();

    let rejectRead: ((error: Error) => void) | undefined;
    const failed = pollOrderTrack({
      read: () =>
        new Promise((_resolve, reject) => {
          rejectRead = reject;
        }),
      onSnapshot: () => undefined,
      sleep: async () => undefined,
    });
    failed();
    rejectRead?.(new Error('closed'));
    await flush();

    let slept = false;
    let halt = (): void => undefined;
    halt = pollOrderTrack({
      read: async () => ({
        status: 'RIDER_ON_THE_WAY',
        latitude: null,
        longitude: null,
        distanceMeters: null,
        durationSeconds: null,
      }),
      onSnapshot: () => halt(),
      sleep: async () => {
        slept = true;
      },
    });
    await flush();
    expect(slept).toBe(false);
  });

  it('loads the tracking endpoint and stops the timer when the screen closes', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    const fetchImpl = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          order: { status: 'RIDER_ASSIGNED' },
          rider: { latitude: 1, longitude: 2, recordedAt: '2026-12-21T10:00:00Z' },
        }),
    })) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createTrackingApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.snapshot('token', 'order 1')).resolves.toMatchObject({
      status: 'RIDER_ASSIGNED',
    });
    const calls = fetchImpl.mock.calls as unknown as [string][];
    expect(calls[0]?.[0]).toContain('/api/v1/orders/order%201/tracking');

    const seen: string[] = [];
    const stop = api.follow('token', 'order-1', (snapshot) => seen.push(snapshot.status));
    await flush();
    expect(seen).toEqual(['RIDER_ASSIGNED']);
    stop();
    await jest.advanceTimersByTimeAsync(12_000);
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    fetchImpl.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          order: { status: 'RIDER_ON_THE_WAY' },
          rider: { latitude: 1, longitude: 2, recordedAt: '2026-12-21T10:00:00Z' },
        }),
    } as Response);
    fetchImpl.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          order: { status: 'DELIVERED' },
          rider: null,
        }),
    } as Response);
    const followed: string[] = [];
    api.follow('token', 'order-2', (snapshot) => followed.push(snapshot.status));
    await flush();
    expect(followed).toEqual(['RIDER_ON_THE_WAY']);
    await jest.advanceTimersByTimeAsync(12_000);
    await flush();
    expect(followed).toEqual(['RIDER_ON_THE_WAY', 'DELIVERED']);
    const callsAfterDelivery = fetchImpl.mock.calls.length;
    await jest.advanceTimersByTimeAsync(12_000);
    expect(fetchImpl.mock.calls.length).toBe(callsAfterDelivery);
    jest.useRealTimers();
  });
});

function flush(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}
