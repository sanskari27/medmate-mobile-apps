import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppDispatch, useAppSelector } from '../../../hooks/use-store';
import { refreshSession } from '../store/auth.slice';
import { ACCESS_REFRESH_RETRY_MS, refreshDelayMs } from '../utils/session-refresh';

/** Keeps the signed-in session alive while the app is open and when it returns. */
export function useSessionKeepAlive() {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const expiresIn = useAppSelector((state) => state.auth.session?.expiresIn ?? 0);

  useEffect(() => {
    if (accessToken === null) return;

    let cancelled = false;
    const started = Date.now();
    const wait = refreshDelayMs(expiresIn);
    let timer = setTimeout(run, wait);

    function run() {
      void dispatch(refreshSession()).then((action) => {
        if (cancelled || !refreshSession.rejected.match(action) || action.meta.condition) return;
        timer = setTimeout(run, ACCESS_REFRESH_RETRY_MS);
      });
    }

    function onChange(next: AppStateStatus) {
      if (next !== 'active') return;
      if (Date.now() - started < wait) return;
      clearTimeout(timer);
      run();
    }

    const subscription = AppState.addEventListener('change', onChange);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [accessToken, dispatch, expiresIn]);
}
