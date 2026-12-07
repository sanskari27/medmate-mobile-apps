import { getApp } from '@react-native-firebase/app';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
} from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { requestJson } from '../api/client';
import { createRequestId } from '../network/request-id';
import { publishOfferWake } from '../ride-offer/wake';
import {
  publishOfferHint,
  publishOrderRefresh,
  publishPaymentCollected,
  publishProfileReload,
  pushPlatform,
  riderPushTarget,
  type PushData,
} from './target';

export type RemotePush = {
  title?: string;
  body?: string;
  data: PushData;
};

type PushMessaging = {
  requestPermission(): Promise<boolean>;
  getToken(): Promise<string>;
  onTokenRefresh(listener: (token: string) => void): () => void;
  onMessage(listener: (message: RemotePush) => void): () => void;
  onOpened(listener: (message: RemotePush) => void): () => void;
  initial(): Promise<RemotePush | null>;
};

type NotificationPoster = {
  schedule(message: RemotePush): Promise<void>;
  onResponse(listener: (data: PushData) => void): () => void;
};

export function createRiderPushSession(options: {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  messaging?: PushMessaging;
  notifications?: NotificationPoster;
  platform?: 'IOS' | 'ANDROID';
}) {
  const transport = options.messaging ?? firebaseMessaging();
  const notifications = options.notifications ?? expoPoster();
  const platform = options.platform ?? pushPlatform(Platform.OS);
  let current: string | null = null;

  async function send(method: 'PUT' | 'DELETE', accessToken: string, token: string) {
    await requestJson(
      options.baseUrl,
      {
        method,
        path: '/api/v1/rider/push-token',
        token: accessToken,
        body: { token, platform },
        requestId: createRequestId(),
      },
      options.fetchImpl,
    );
  }

  return {
    async register(accessToken: string): Promise<() => void> {
      const allowed = await transport.requestPermission();
      if (!allowed) throw new Error('Notification permission was not granted');
      const token = await transport.getToken();
      await send('PUT', accessToken, token);
      current = token;
      return transport.onTokenRefresh((next) => {
        current = next;
        void send('PUT', accessToken, next).catch((error: unknown) => {
          console.warn('Rider push token refresh failed', error);
        });
      });
    },
    registered: () => current != null,
    async unregister(accessToken: string): Promise<void> {
      const token = current ?? (await transport.getToken().catch(() => ''));
      current = null;
      if (!token) return;
      await send('DELETE', accessToken, token);
    },
    listen(): () => void {
      const open = (data: PushData) => {
        if (data.type === 'order_available') {
          publishOfferWake();
          return;
        }
        if (data.type === 'payment_collected' && data.id) {
          publishPaymentCollected(data.id);
          return;
        }
        const target = riderPushTarget(data);
        if (target === 'orders') publishOrderRefresh();
        if (target === 'verification') publishProfileReload();
      };
      const stops = [
        transport.onMessage((message) => {
          if (message.data.type === 'order_available') {
            publishOfferHint(message.data);
            publishOfferWake();
            return;
          }
          if (message.data.type === 'payment_collected' && message.data.id) {
            publishPaymentCollected(message.data.id);
            void notifications.schedule(message).catch(() => undefined);
            return;
          }
          void notifications.schedule(message).catch(() => undefined);
          open(message.data);
        }),
        transport.onOpened((message) => open(message.data)),
        notifications.onResponse(open),
      ];
      void transport.initial().then((message) => {
        if (message) open(message.data);
      });
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}

export type RiderPushSession = ReturnType<typeof createRiderPushSession>;

let session: RiderPushSession | null = null;

export function riderPushSession(baseUrl: string): RiderPushSession {
  if (session) return session;
  session = createRiderPushSession({ baseUrl });
  return session;
}

export function setRiderPushSession(next: RiderPushSession | null): void {
  session = next;
}

export function riderPushRegistered(): boolean {
  return session?.registered() ?? false;
}

function firebaseMessaging(): PushMessaging {
  const client = getMessaging(getApp());
  return {
    async requestPermission() {
      const status = await requestPermission(client);
      return (
        status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL
      );
    },
    getToken: () => getToken(client),
    onTokenRefresh: (listener) => onTokenRefresh(client, listener),
    onMessage: (listener) => onMessage(client, (message) => listener(remoteFrom(message))),
    onOpened: (listener) =>
      onNotificationOpenedApp(client, (message) => listener(remoteFrom(message))),
    async initial() {
      const message = await getInitialNotification(client);
      return message ? remoteFrom(message) : null;
    },
  };
}

function remoteFrom(message: {
  notification?: { title?: string; body?: string };
  data?: { [key: string]: string | object };
}): RemotePush {
  const data: PushData = {};
  for (const [key, value] of Object.entries(message.data ?? {})) {
    if (typeof value === 'string') data[key] = value;
  }
  return { title: message.notification?.title, body: message.notification?.body, data };
}

function expoPoster(): NotificationPoster {
  return {
    async schedule(message) {
      if (!message.title && !message.body) return;
      await Notifications.scheduleNotificationAsync({
        content: { title: message.title, body: message.body, data: message.data },
        trigger: null,
      });
    },
    onResponse(listener) {
      const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
        listener(strings(response.notification.request.content.data));
      });
      return () => subscription.remove();
    },
  };
}

function strings(data: Record<string, unknown> | undefined): PushData {
  const copy: PushData = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (typeof value === 'string') copy[key] = value;
  }
  return copy;
}
