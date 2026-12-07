import messaging, { AuthorizationStatus } from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';

import {
  currentOfferHint,
  publishOfferHint,
  orderRefreshGeneration,
  publishOrderRefresh,
  publishProfileReload,
  subscribePaymentCollected,
  pushPlatform,
  resetOrderRefresh,
  riderPushTarget,
  subscribeOrderRefresh,
  subscribeProfileReload,
} from './target';
import { offerWakeGeneration, resetOfferWake } from '../ride-offer/wake';
import {
  createRiderPushSession,
  riderPushRegistered,
  riderPushSession,
  setRiderPushSession,
} from './session';

describe('rider push targets', () => {
  it('routes orders and verification and resets the refresh bus', () => {
    expect(riderPushTarget({ type: 'order_available', id: '1' })).toBe('orders');
    expect(riderPushTarget({ type: 'order', id: '1' })).toBe('orders');
    expect(riderPushTarget({ type: 'payment_collected', id: '1' })).toBe('orders');
    expect(riderPushTarget({ type: 'rider_verification', id: '1' })).toBe('verification');
    expect(riderPushTarget(undefined)).toBeNull();
    expect(riderPushTarget({ type: 'other' })).toBeNull();
    publishOfferHint({ type: 'order_available', distanceMeters: 'nope', durationSeconds: '-1' });
    expect(currentOfferHint()).toEqual({ distanceMeters: null, durationSeconds: null });
    resetOrderRefresh();
    expect(pushPlatform('ios')).toBe('IOS');
    expect(pushPlatform('android')).toBe('ANDROID');

    const seen = jest.fn();
    const stop = subscribeOrderRefresh(seen);
    publishOrderRefresh();
    expect(seen).toHaveBeenCalled();
    expect(orderRefreshGeneration()).toBe(1);
    stop();
    const reloads = jest.fn();
    const stopReload = subscribeProfileReload(reloads);
    publishProfileReload();
    expect(reloads).toHaveBeenCalled();
    stopReload();
    resetOrderRefresh();
    expect(orderRefreshGeneration()).toBe(0);
  });
});

describe('createRiderPushSession', () => {
  it('registers, refreshes, and opens an available order', async () => {
    let calls = 0;
    let refreshed: (token: string) => void = () => undefined;
    let onMessage: (message: {
      title?: string;
      body?: string;
      data: Record<string, string>;
    }) => void = () => undefined;
    const fetchImpl = jest.fn(async () => {
      calls += 1;
      if (calls === 2) throw new Error('refresh');
      return new Response(null, { status: 204 });
    });
    const orders = jest.fn();
    const stopWatch = subscribeOrderRefresh(orders);
    const push = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      platform: 'IOS',
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: (listener) => {
          refreshed = listener;
          return () => undefined;
        },
        onMessage: (listener) => {
          onMessage = listener;
          return () => undefined;
        },
        onOpened: (listener) => {
          listener({ data: { type: 'payment_collected', id: 'order-9' } });
          return () => undefined;
        },
        initial: async () => ({ data: { type: 'rider_verification', id: 'rider' } }),
      },
    });
    await push.register('access');
    refreshed('next-token-0123456789abcdef');
    const reloads = jest.fn();
    const stopReload = subscribeProfileReload(reloads);
    const stop = push.listen();
    onMessage({
      title: 'New delivery',
      body: 'A pharmacy order is ready to claim.',
      data: {
        type: 'order_available',
        id: 'order-1',
        distanceMeters: '800',
        durationSeconds: '240',
      },
    });
    onMessage({ title: 'Updated', data: { type: 'order', id: 'order-2' } });
    const paid = jest.fn();
    const stopPaid = subscribePaymentCollected(paid);
    onMessage({
      title: 'Payment received',
      body: '₹10.00 collected for this order.',
      data: { type: 'payment_collected', id: 'order-9' },
    });
    expect(push.registered()).toBe(true);
    expect(paid).toHaveBeenCalledWith('order-9');
    await Promise.resolve();
    expect(currentOfferHint()).toEqual({ distanceMeters: 800, durationSeconds: 240 });
    expect(offerWakeGeneration()).toBe(1);
    expect(orders).toHaveBeenCalled();
    expect(reloads).toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ content: expect.objectContaining({ title: 'Updated' }) }),
    );
    stop();
    stopWatch();
    stopReload();
    stopPaid();
    await push.unregister('access');
    expect(push.registered()).toBe(false);
    resetOrderRefresh();
    resetOfferWake();
  });

  it('skips permission denial, a missing token, and a failed refresh', async () => {
    const fetchImpl = jest.fn(async () => new Response(null, { status: 204 }));
    const denied = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      messaging: {
        requestPermission: async () => false,
        getToken: async () => '',
        onTokenRefresh: () => () => undefined,
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await expect(denied.register('access')).rejects.toThrow(
      'Notification permission was not granted',
    );
    await denied.unregister('access');
    expect(fetchImpl).not.toHaveBeenCalled();

    let calls = 0;
    const refreshed = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => {
        calls += 1;
        if (calls > 1) throw new Error('refresh');
        return new Response(null, { status: 204 });
      },
      messaging: {
        requestPermission: async () => true,
        getToken: async () => {
          throw new Error('missing');
        },
        onTokenRefresh: (listener) => {
          listener('next-token-0123456789abcdef');
          return () => undefined;
        },
        onMessage: () => () => undefined,
        onOpened: (listener) => {
          listener({ data: {} });
          return () => undefined;
        },
        initial: async () => null,
      },
    });
    await expect(refreshed.register('access')).rejects.toThrow('missing');
    await expect(refreshed.unregister('access')).resolves.toBeUndefined();
  });

  it('reads the Firebase client', async () => {
    const client = messaging();
    jest.mocked(client.requestPermission).mockResolvedValueOnce(AuthorizationStatus.DENIED);
    const skipped = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => new Response(null, { status: 204 }),
    });
    await expect(skipped.register('access')).rejects.toThrow(
      'Notification permission was not granted',
    );
    jest.mocked(client.requestPermission).mockResolvedValueOnce(AuthorizationStatus.PROVISIONAL);
    jest.mocked(client.getInitialNotification).mockResolvedValueOnce({
      notification: { title: 'New delivery' },
      data: { type: 'order_available', id: 'order-1', nested: { skip: true } },
    } as never);
    let messageListener: (message: object) => void = () => undefined;
    let openedListener: (message: object) => void = () => undefined;
    jest.mocked(client.onMessage).mockImplementation((listener) => {
      messageListener = listener as (message: object) => void;
      return () => undefined;
    });
    jest.mocked(client.onNotificationOpenedApp).mockImplementation((listener) => {
      openedListener = listener as (message: object) => void;
      return () => undefined;
    });
    jest.mocked(Notifications.scheduleNotificationAsync).mockRejectedValueOnce(new Error('busy'));
    const push = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => new Response(null, { status: 204 }),
    });
    const refreshStop = await push.register('access');
    refreshStop();
    const stop = push.listen();
    messageListener({ notification: { title: 'New' }, data: { type: 'order_available', id: '1' } });
    messageListener({ body: 'Body only', data: { type: 'order', id: '1' } });
    messageListener({});
    openedListener({ data: { type: 'rider_verification', id: '1', extra: { skip: true } } });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    push.listen()();
    const response = Notifications.addNotificationResponseReceivedListener as jest.Mock;
    const listener = response.mock.calls.at(-1)?.[0] as (event: {
      notification: { request: { content: { data: Record<string, unknown> } } };
    }) => void;
    listener({
      notification: { request: { content: { data: { type: 'order_available', id: '2' } } } },
    });
    listener({
      notification: { request: { content: { data: { type: 'order', id: '1', extra: 1 } } } },
    });
    listener({ notification: { request: { content: { data: undefined } } } } as never);
    stop();
    jest.mocked(client.onMessage).mockImplementation(() => () => undefined);
    jest.mocked(client.onNotificationOpenedApp).mockImplementation(() => () => undefined);
    resetOfferWake();
    setRiderPushSession(null);
    expect(riderPushRegistered()).toBe(false);
  });

  it('ignores a notification that cannot be posted', async () => {
    let onMessage: (message: { title?: string; data: Record<string, string> }) => void = () =>
      undefined;
    const push = createRiderPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => new Response(null, { status: 204 }),
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'token',
        onTokenRefresh: () => () => undefined,
        onMessage: (listener) => {
          onMessage = listener;
          return () => undefined;
        },
        onOpened: () => () => undefined,
        initial: async () => null,
      },
      notifications: {
        schedule: async () => {
          throw new Error('busy');
        },
        onResponse: () => () => undefined,
      },
    });
    const stop = push.listen();
    onMessage({ title: 'Hi', data: { type: 'order', id: '1' } });
    onMessage({ title: 'Paid', data: { type: 'payment_collected', id: 'order-9' } });
    await Promise.resolve();
    await Promise.resolve();
    stop();
    expect(riderPushSession('http://api.test')).toBe(riderPushSession('http://api.test'));
    setRiderPushSession({
      register: async () => () => undefined,
      unregister: async () => undefined,
      registered: () => false,
      listen: () => () => undefined,
    });
    expect(AuthorizationStatus.NOT_DETERMINED).toBe(-1);
  });
});
