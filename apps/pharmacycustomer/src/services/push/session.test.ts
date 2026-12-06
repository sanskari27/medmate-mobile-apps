import messaging, { AuthorizationStatus } from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';

import { ApiError } from '../api/problem';
import {
  createPushSession,
  customerPushSession,
  firebaseMessaging,
  setCustomerPushSession,
} from './session';
import { customerPushTarget, openCustomerPush, pushPlatform } from './target';

describe('customer push targets', () => {
  it('maps order, prescription, and medicine-request payloads', () => {
    const navigation = { navigate: jest.fn() };
    const order = customerPushTarget({ type: 'order', id: 'order-1' });
    const prescription = customerPushTarget({ type: 'prescription', id: 'rx-1' });
    const request = customerPushTarget({ type: 'medicine_request', id: 'req-1' });
    expect(order).toEqual({ screen: 'order', id: 'order-1' });
    expect(customerPushTarget({ type: 'order' })).toBeNull();
    expect(customerPushTarget({ type: 'prescription' })).toBeNull();
    expect(customerPushTarget(undefined)).toBeNull();
    expect(customerPushTarget({ type: 'other', id: 'x' })).toBeNull();
    if (order) openCustomerPush(navigation, order);
    if (prescription) openCustomerPush(navigation, prescription);
    if (request) openCustomerPush(navigation, request);
    expect(navigation.navigate).toHaveBeenNthCalledWith(1, 'OrderDetails', { orderId: 'order-1' });
    expect(navigation.navigate).toHaveBeenNthCalledWith(2, 'PrescriptionDetail', {
      uploadId: 'rx-1',
      purpose: 'library',
    });
    expect(navigation.navigate).toHaveBeenNthCalledWith(3, 'MedicineRequests');
    expect(pushPlatform('ios')).toBe('IOS');
    expect(pushPlatform('android')).toBe('ANDROID');
  });
});

describe('createPushSession', () => {
  const fetchImpl = jest.fn(async () => new Response(null, { status: 204 }));

  beforeEach(() => {
    fetchImpl.mockClear();
  });

  it('stores a token and refreshes it', async () => {
    let refreshed: (token: string) => void = () => undefined;
    const push = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      platform: 'ANDROID',
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: (listener) => {
          refreshed = listener;
          return () => undefined;
        },
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await push.register('access');
    expect(fetchImpl).toHaveBeenCalled();
    refreshed('next-token-0123456789abcdef');
    await Promise.resolve();
    await push.unregister('access');
    expect(fetchImpl.mock.calls.length).toBeGreaterThan(1);
  });

  it('does nothing when permission is denied or the token cannot be read', async () => {
    const denied = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      messaging: {
        requestPermission: async () => false,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: () => () => undefined,
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await expect(denied.register('access')).rejects.toThrow(
      'Notification permission was not granted',
    );
    expect(fetchImpl).not.toHaveBeenCalled();

    const missing = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      messaging: {
        requestPermission: async () => true,
        getToken: async () => {
          throw new Error('missing');
        },
        onTokenRefresh: () => () => undefined,
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await expect(missing.unregister('access')).resolves.toBeUndefined();
  });

  it('shows a foreground message and opens the tapped payload', async () => {
    let onMessage: (message: {
      title?: string;
      body?: string;
      data: Record<string, string>;
    }) => void = () => undefined;
    let onOpened: (message: {
      title?: string;
      body?: string;
      data: Record<string, string>;
    }) => void = () => undefined;
    const opened: Record<string, string>[] = [];
    const push = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl,
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: () => () => undefined,
        onMessage: (listener) => {
          onMessage = listener;
          return () => undefined;
        },
        onOpened: (listener) => {
          onOpened = listener;
          return () => undefined;
        },
        initial: async () => ({ data: { type: 'order', id: 'order-9' } }),
      },
    });
    const stop = push.listen((data) => opened.push(data));
    jest.mocked(Notifications.scheduleNotificationAsync).mockRejectedValueOnce(new Error('busy'));
    onMessage({
      title: 'Pharmacy accepted',
      body: 'We are finding a rider.',
      data: { type: 'order', id: '1' },
    });
    onMessage({ body: 'Only body', data: {} });
    onMessage({ data: {} });
    onOpened({ data: { type: 'prescription', id: 'rx' } });
    onOpened({ data: {} });
    await Promise.resolve();
    expect(opened.map((item) => item.type)).toEqual(['prescription', 'order']);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled();
    const response = Notifications.addNotificationResponseReceivedListener as jest.Mock;
    const listener = response.mock.calls.at(-1)?.[0] as (event: {
      notification: { request: { content: { data: Record<string, unknown> } } };
    }) => void;
    listener({
      notification: {
        request: { content: { data: { type: 'medicine_request', id: 'r', extra: 1 } } },
      },
    });
    expect(opened.at(-1)?.type).toBe('medicine_request');
    listener({ notification: { request: { content: { data: undefined } } } } as never);
    stop();
    const quiet = createPushSession({
      baseUrl: 'http://api.test',
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: () => () => undefined,
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    quiet.listen(() => undefined)();
  });

  it('uses the Firebase client when no transport is injected', async () => {
    const client = messaging();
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
    jest.mocked(client.getInitialNotification).mockResolvedValueOnce({
      notification: { title: 'Delivered' },
      data: { type: 'order', id: 'order-1', nested: { skip: true } },
    } as never);
    const transport = firebaseMessaging();
    transport.onTokenRefresh(() => undefined)();
    await expect(transport.requestPermission()).resolves.toBe(true);
    await expect(transport.getToken()).resolves.toBe('test-fcm-token-0123456789abcdef');
    const seen: string[] = [];
    transport.onMessage((message) => seen.push(message.title ?? ''));
    messageListener({ notification: { title: 'On the way' }, data: { type: 'order', id: '1' } });
    messageListener({});
    transport.onOpened((message) => seen.push(message.data.type ?? ''));
    openedListener({ data: { type: 'order', id: '1' } });
    await expect(transport.initial()).resolves.toMatchObject({ title: 'Delivered' });
    expect(seen).toEqual(['On the way', '', 'order']);
    expect(AuthorizationStatus.DENIED).toBe(0);

    jest.mocked(client.requestPermission).mockResolvedValueOnce(AuthorizationStatus.PROVISIONAL);
    await expect(firebaseMessaging().requestPermission()).resolves.toBe(true);
    jest.mocked(client.requestPermission).mockResolvedValueOnce(AuthorizationStatus.DENIED);
    await expect(firebaseMessaging().requestPermission()).resolves.toBe(false);
    jest.mocked(client.getInitialNotification).mockResolvedValueOnce(null);
    await expect(firebaseMessaging().initial()).resolves.toBeNull();

    setCustomerPushSession(null);
    const created = customerPushSession();
    expect(customerPushSession('http://api.test')).toBe(created);
    setCustomerPushSession({
      register: async () => () => undefined,
      unregister: async () => undefined,
      listen: () => () => undefined,
    });
  });
});

describe('push failures', () => {
  it('surfaces a rejected token save and ignores a failed refresh', async () => {
    let calls = 0;
    const push = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => {
        calls += 1;
        if (calls > 1) throw new Error('refresh');
        return new Response(null, { status: 204 });
      },
      messaging: {
        requestPermission: async () => true,
        getToken: async () => 'abcdefghijklmnopqrstuvwxyz',
        onTokenRefresh: (listener) => {
          listener('next-token-0123456789abcdef');
          return () => undefined;
        },
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await push.register('access');
    await Promise.resolve();

    const rejected = createPushSession({
      baseUrl: 'http://api.test',
      fetchImpl: async () => {
        throw new ApiError(0, 'Network', 'offline');
      },
      messaging: {
        requestPermission: async () => true,
        getToken: async () => '',
        onTokenRefresh: () => () => undefined,
        onMessage: () => () => undefined,
        onOpened: () => () => undefined,
        initial: async () => null,
      },
    });
    await expect(rejected.register('access')).rejects.toBeInstanceOf(ApiError);
    await expect(rejected.unregister('access')).resolves.toBeUndefined();
  });
});
