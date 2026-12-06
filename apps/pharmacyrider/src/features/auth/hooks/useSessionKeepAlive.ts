import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppSelector } from '../../../hooks/use-store';
import { renewAccessToken } from '../../../services/api/session-bridge';

const leadMs = 60_000;
const minMs = 1_000;
const retryMs = 30_000;

function refreshDelayMs(expiresInSeconds: number): number {
  const lifetimeMs = Math.max(0, expiresInSeconds) * 1000;
  const lead = Math.min(leadMs, Math.floor(lifetimeMs / 5));
  return Math.max(minMs, lifetimeMs - lead);
}

/** Keeps the signed-in rider session alive while the app is open and when it returns. */
export function useSessionKeepAlive() {
  const accessToken = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const expiresIn = useAppSelector((state) => state.auth.session?.expiresIn ?? 0);

  useEffect(() => {
    if (accessToken === null) return;

    let cancelled = false;
    const started = Date.now();
    const wait = refreshDelayMs(expiresIn);
    let timer = setTimeout(run, wait);

    function run() {
      void renewAccessToken().then((token) => {
        if (cancelled || token) return;
        timer = setTimeout(run, retryMs);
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
  }, [accessToken, expiresIn]);
}
