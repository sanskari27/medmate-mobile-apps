import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppDispatch, useAppSelector } from '../../../hooks/use-store';
import { syncDoseReminders } from '../store/sync-dose-reminders';

/** Writes OS-held dose alarms when signed in, and refreshes them when the app returns. */
export function useDoseReminders() {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.session?.accessToken ?? null);

  useEffect(() => {
    if (accessToken === null) return;

    void dispatch(syncDoseReminders());

    function onChange(next: AppStateStatus) {
      if (next !== 'active') return;
      void dispatch(syncDoseReminders());
    }

    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, [accessToken, dispatch]);
}
