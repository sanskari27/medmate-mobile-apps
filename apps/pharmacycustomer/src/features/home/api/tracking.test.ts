import { orderTrackingDistance, orderTrackingEta } from '../utils/copy';
import {
  createTrackingApi,
  parseTrackMessage,
  parseTrackingSnapshot,
  trackSocketUrl,
  watchOrderTrack,
  type TrackSocket,
} from './tracking';

describe('order tracking', () => {
  it('builds the socket url and reads a snapshot', () => {
    expect(trackSocketUrl('https://pharmacy-server.medmate.in/')).toBe(
      'wss://pharmacy-server.medmate.in/orders/track',
    );
    expect(trackSocketUrl('http://127.0.0.1:8080')).toBe('ws://127.0.0.1:8080/orders/track');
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
  });

  it('subscribes after auth and keeps the latest fix until delivery', () => {
    const socket: TrackSocket = {
      send: jest.fn(),
      close: jest.fn(),
      onopen: null,
      onmessage: null,
      onclose: null,
      onerror: null,
    };
    const fixes: number[] = [];
    const ends: string[] = [];
    const statuses: string[] = [];
    watchOrderTrack({
      url: 'ws://127.0.0.1:8080/orders/track',
      token: 'access',
      orderId: 'order-1',
      onFix: (fix) => fixes.push(fix.latitude),
      onEnd: (end) => ends.push(end),
      onStatus: (next) => statuses.push(next),
      open: () => socket,
    });
    socket.onopen?.();
    expect(socket.send).toHaveBeenCalledWith(
      JSON.stringify({ type: 'auth', accessToken: 'access' }),
    );
    socket.onmessage?.({ data: '{"type":"ready"}' });
    expect(socket.send).toHaveBeenCalledWith(
      JSON.stringify({ type: 'subscribe', orderId: 'order-1' }),
    );
    socket.onmessage?.({ data: '{"type":"heartbeat"}' });
    socket.onmessage?.({ data: '{"type":"status","status":"RIDER_ARRIVED_CUSTOMER"}' });
    socket.onmessage?.({ data: '{"type":"status","status":""}' });
    socket.onmessage?.({
      data: '{"type":"fix","latitude":12.1,"longitude":77.2,"distanceMeters":400,"durationSeconds":90}',
    });
    socket.onmessage?.({ data: '{"type":"delivered"}' });
    expect(fixes).toEqual([12.1]);
    expect(statuses).toEqual(['RIDER_ARRIVED_CUSTOMER']);
    expect(ends).toEqual(['delivered']);
    expect(socket.close).toHaveBeenCalled();
    expect(parseTrackMessage('not-json')).toEqual({ type: 'ignore' });
    expect(parseTrackMessage('null')).toEqual({ type: 'ignore' });
    expect(parseTrackMessage('{"type":1}')).toEqual({ type: 'ignore' });
    expect(parseTrackMessage('{"type":"cancelled"}')).toEqual({ type: 'end', end: 'cancelled' });
    expect(parseTrackMessage('{"type":"expired"}')).toEqual({ type: 'end', end: 'expired' });
    expect(parseTrackMessage('{"type":"fix","latitude":1}')).toEqual({ type: 'ignore' });
    expect(parseTrackMessage('{"type":"status","status":1}')).toEqual({ type: 'ignore' });
    expect(() => parseTrackingSnapshot(null)).toThrow('Tracking was not readable');
    expect(
      parseTrackingSnapshot({ status: 'RIDER_ON_THE_WAY', latitude: Number.NaN }).latitude,
    ).toBe(null);
    expect(trackSocketUrl('pharmacy-server.medmate.in')).toBe(
      'ws://pharmacy-server.medmate.in/orders/track',
    );
    expect(orderTrackingDistance(null)).toBeNull();
    expect(orderTrackingDistance(-1)).toBeNull();
    expect(orderTrackingDistance(12.4)).toBe('12 m away');
    expect(orderTrackingDistance(1500)).toBe('1.5 km away');
    expect(orderTrackingEta(null)).toBeNull();
    expect(orderTrackingEta(-5)).toBeNull();
    expect(orderTrackingEta(0)).toBe('About 1 min away');
    expect(orderTrackingEta(90)).toBe('About 2 min away');
  });

  it('opens the real socket, reads the snapshot, and ignores a socket that cannot open', async () => {
    const fetchImpl = jest.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              status: 'RIDER_ASSIGNED',
              latitude: 1,
              longitude: 2,
              distanceMeters: null,
              durationSeconds: null,
            }),
        }) as Response,
    );
    const api = createTrackingApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.snapshot('token', 'order 1')).resolves.toMatchObject({
      status: 'RIDER_ASSIGNED',
    });
    const calls = fetchImpl.mock.calls as unknown as [string][];
    expect(calls[0]?.[0]).toContain('/api/v1/orders/order%201/tracking');

    const previous = globalThis.WebSocket;
    const opened: TrackSocket[] = [];
    globalThis.WebSocket = class FakeSocket {
      onopen: (() => void) | null = null;
      onmessage: ((event: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        opened.push(this);
        this.url = url;
      }
      url = '';
      send = jest.fn();
      close = jest.fn(() => {
        throw new Error('closed');
      });
    } as unknown as typeof WebSocket;
    const stop = api.watch(
      'token',
      'order-1',
      () => undefined,
      () => undefined,
    );
    const noted: string[] = [];
    const follow = api.watch(
      'token',
      'order-2',
      () => undefined,
      () => undefined,
      (next) => {
        noted.push(next);
      },
    );
    opened[1]?.onmessage?.({ data: '{"type":"status","status":"RIDER_ARRIVED_CUSTOMER"}' });
    expect(noted).toEqual(['RIDER_ARRIVED_CUSTOMER']);
    follow();
    opened[0]?.onopen?.();
    opened[0]?.onerror?.();
    opened[0]?.onclose?.();
    stop();
    stop();
    globalThis.WebSocket = undefined as unknown as typeof WebSocket;
    const missing = watchOrderTrack({
      url: 'ws://127.0.0.1/orders/track',
      token: 'token',
      orderId: 'order-1',
      onFix: () => undefined,
      onEnd: () => undefined,
    });
    expect(missing()).toBeUndefined();
    globalThis.WebSocket = previous;

    const refused = watchOrderTrack({
      url: 'ws://127.0.0.1/orders/track',
      token: 'token',
      orderId: 'order-1',
      onFix: () => undefined,
      onEnd: () => undefined,
      open: () => {
        throw new Error('no socket');
      },
    });
    expect(refused()).toBeUndefined();
  });
});
