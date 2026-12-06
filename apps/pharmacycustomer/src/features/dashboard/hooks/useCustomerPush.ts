import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { loadPrivacy } from '../../profile/store/profile.slice';
import { useAppDispatch, useAppSelector } from '../../../hooks/use-store';
import { configuredApiBaseUrl } from '../../../config/env';
import { customerPushSession, type PushSession } from '../../../services/push/session';
import {
  customerPushTarget,
  openCustomerPush,
  type PushNavigation,
} from '../../../services/push/target';

export function useCustomerPush(
  navigation: PushNavigation,
  push: PushSession = customerPushSession(configuredApiBaseUrl()),
) {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const notifications = useAppSelector((state) => state.profile.privacy?.permissions.notifications);
  const privacyStatus = useAppSelector((state) => state.profile.privacyStatus);
  const previous = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    if (!accessToken || privacyStatus !== 'idle') return;
    void dispatch(loadPrivacy());
  }, [accessToken, privacyStatus, dispatch]);

  useEffect(() => {
    if (Platform.OS === 'ios' || !accessToken) return;
    if (previous.current === true && notifications === false) {
      void push.unregister(accessToken).catch(() => undefined);
    }
    previous.current = notifications;
  }, [accessToken, notifications, push]);

  useEffect(() => {
    if (Platform.OS === 'ios' || !accessToken || notifications !== true) return undefined;
    let live = true;
    let stopRefresh: () => void = () => undefined;
    void push
      .register(accessToken)
      .then((stop) => {
        if (!live) stop();
        else stopRefresh = stop;
      })
      .catch((error: unknown) => {
        console.warn('Customer push registration failed', error);
      });
    const unlisten = push.listen((data) => {
      const target = customerPushTarget(data);
      if (target) openCustomerPush(navigation, target);
    });
    return () => {
      live = false;
      stopRefresh();
      unlisten();
    };
  }, [accessToken, notifications, navigation, push]);
}
