import { useEffect } from 'react';
import { Platform } from 'react-native';

import { configuredApiBaseUrl } from '../../../config/env';
import {
  riderPushSession,
  setRiderPushSession,
  type RiderPushSession,
} from '../../../services/push/session';

export function useRiderPush(
  accessToken: string,
  push: RiderPushSession = riderPushSession(configuredApiBaseUrl()),
) {
  useEffect(() => {
    if (!accessToken || Platform.OS === 'ios') return undefined;
    let live = true;
    let stopRefresh: () => void = () => undefined;
    void push
      .register(accessToken)
      .then((stop) => {
        if (!live) stop();
        else stopRefresh = stop;
      })
      .catch((error: unknown) => {
        console.warn('Rider push registration failed', error);
      });
    const unlisten = push.listen();
    return () => {
      live = false;
      stopRefresh();
      unlisten();
      void push.unregister(accessToken).catch(() => undefined);
    };
  }, [accessToken, push]);
}

export function installIdleRiderPush(): void {
  setRiderPushSession({
    register: async () => () => undefined,
    unregister: async () => undefined,
    registered: () => false,
    listen: () => () => undefined,
  });
}
