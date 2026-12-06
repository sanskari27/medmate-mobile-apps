import { useEffect } from 'react';

import { configuredApiBaseUrl } from '../../../config/env';
import { createAuthApi } from '../api/auth.api';
import {
  installRefresh,
  publishSession,
  setSessionAcceptor,
} from '../../../services/api/session-bridge';
import { useAppDispatch, useAppSelector } from '../../../hooks/use-store';
import { selectStatus } from '../../../store/selectors/auth.selectors';
import { sessionDropped, sessionRenewed } from '../store/auth.slice';

/** Publishes the signed-in session so a rejected access token can be refreshed once. */
export function useBoundSession() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectStatus);
  const session = useAppSelector((state) => state.auth.session);

  useEffect(() => {
    installRefresh((refreshToken) => createAuthApi(configuredApiBaseUrl()).refresh(refreshToken));
    setSessionAcceptor((next) => {
      dispatch(next ? sessionRenewed(next) : sessionDropped());
    });
    return () => {
      installRefresh(null);
      setSessionAcceptor(null);
    };
  }, [dispatch]);

  useEffect(() => {
    if (status === 'unknown') return;
    publishSession(status === 'signedIn' ? session : null);
  }, [session, status]);
}
