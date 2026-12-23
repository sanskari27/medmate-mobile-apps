import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View, type AppStateStatus } from 'react-native';
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from '@expo-google-fonts/outfit';

import { useBoundSession } from '../features/auth/hooks/useBoundSession';
import { useSessionKeepAlive } from '../features/auth/hooks/useSessionKeepAlive';
import { AuthFlow } from '../features/auth/screens/AuthFlow/AuthFlow';
import { restoreSession } from '../features/auth/store/auth.slice';
import { useAppDispatch, useAppSelector } from '../hooks/use-store';
import { selectStatus } from '../store/selectors/auth.selectors';
import { AppProviders } from './providers';
import { SplashScreen } from './splash/SplashScreen/SplashScreen';

const splashMinimumMs = 1000;
const restoreRetryMs = 30_000;

export function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  });
  const [splashHeld, setSplashHeld] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setSplashHeld(false), splashMinimumMs);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppProviders>
      <AppShell fontsLoaded={fontsLoaded} splashHeld={splashHeld} />
    </AppProviders>
  );
}

function AppShell({ fontsLoaded, splashHeld }: { fontsLoaded: boolean; splashHeld: boolean }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectStatus);
  useBoundSession();
  useSessionKeepAlive();
  const splash = useSplashDismiss();
  const holdSplash = !fontsLoaded || splashHeld || status === 'unknown';

  useEffect(() => {
    if (status !== 'unknown') return;
    const restoring = { current: false };
    const run = () => {
      if (restoring.current) return;
      restoring.current = true;
      void dispatch(restoreSession()).finally(() => {
        restoring.current = false;
      });
    };
    run();
    const timer = setInterval(run, restoreRetryMs);
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') run();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [dispatch, status]);

  return (
    <View style={styles.root}>
      <View
        style={styles.root}
        importantForAccessibility={holdSplash || splash.mounted ? 'no-hide-descendants' : 'auto'}
      >
        <AuthFlow />
      </View>
      {splash.mounted ? <SplashScreen fading={!holdSplash} onFaded={splash.dismiss} /> : null}
    </View>
  );
}

function useSplashDismiss() {
  const [mounted, setMounted] = useState(true);
  const dismiss = () => setMounted(false);
  return { mounted, dismiss };
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
