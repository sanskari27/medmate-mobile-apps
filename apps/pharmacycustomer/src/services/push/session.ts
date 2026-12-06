import { getApp } from '@react-native-firebase/app';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { requestJson } from '../api/client';
import { createRequestId } from '../network/request-id';
import { pushPlatform, type PushData } from './target';

export type RemotePush = {
  title?: string;
  body?: string;
  data: PushData;
};

export type PushMessaging = {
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

const tokenPath = '/api/v1/customer/push-token';

export function createPushSession(options: {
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
        path: tokenPath,
        token: accessToken,
        body: { token, platform },
        requestId: createRequestId(),
        empty: true,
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
          console.warn('Customer push token refresh failed', error);
        });
      });
    },
    async unregister(accessToken: string): Promise<void> {
      const token = current ?? (await transport.getToken().catch(() => ''));
      current = null;
      if (!token) return;
      await send('DELETE', accessToken, token);
    },
    listen(onOpen: (data: PushData) => void): () => void {
      const fromRemote = (message: RemotePush) => {
        if (message.data.type) onOpen(message.data);
      };
      const stops = [
        transport.onMessage((message) => {
          void notifications.schedule(message).catch(() => undefined);
        }),
        transport.onOpened(fromRemote),
        notifications.onResponse(onOpen),
      ];
      void transport.initial().then((message) => {
        if (message) fromRemote(message);
      });
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}

export type PushSession = ReturnType<typeof createPushSession>;

let session: PushSession | null = null;

export function customerPushSession(baseUrl?: string): PushSession {
  if (session) return session;
  session = createPushSession({ baseUrl: baseUrl ?? '' });
  return session;
}

export function setCustomerPushSession(next: PushSession | null): void {
  session = next;
}

export function firebaseMessaging(): PushMessaging {
  const client = getMessaging(getApp());
  return {
    async requestPermission() {
      const status = await requestPermission(client);
      return (
        status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL
      );
    },
    async getToken() {
      await registerDeviceForRemoteMessages(client);
      return getToken(client);
    },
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
  return {
    title: message.notification?.title,
    body: message.notification?.body,
    data,
  };
}

function expoPoster(): NotificationPoster {
  return {
    async schedule(message) {
      if (!message.title && !message.body) return;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body,
          data: message.data,
        },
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
