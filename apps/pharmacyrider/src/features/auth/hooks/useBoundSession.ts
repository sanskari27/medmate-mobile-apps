import { useEffect } from 'react';

import { configuredApiBaseUrl } from '../../../config/env';
import { useAppDispatch, useAppSelector } from '../../../hooks/use-store';
import {
  installRefresh,
  publishSession,
  setSessionAcceptor,
} from '../../../services/api/session-bridge';
import { secureSessionStore } from '../../../services/storage/secure-session';
import { selectStatus } from '../../../store/selectors/auth.selectors';
import { createAuthApi } from '../api/auth.api';
import { sessionDropped, sessionRenewed } from '../store/auth.slice';

/** Publishes the signed-in session so a rejected access token can be refreshed once. */
export function useBoundSession() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectStatus);
  const session = useAppSelector((state) => state.auth.session);

  useEffect(() => {
    installRefresh((refreshToken) => createAuthApi(configuredApiBaseUrl()).refresh(refreshToken));
    setSessionAcceptor((next) => {
      if (next) {
        dispatch(sessionRenewed(next));
        void secureSessionStore.write(next);
        return;
      }
      dispatch(sessionDropped());
      void secureSessionStore.clear();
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
