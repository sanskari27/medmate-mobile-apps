import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from '@expo-google-fonts/outfit';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoginScreen } from '../features/auth/screens/LoginScreen/LoginScreen';
import { SplashScreen } from './splash/SplashScreen/SplashScreen';

const splashMinimumMs = 1000;

export function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  });
  const [splashHeld, setSplashHeld] = useState(true);
  const splash = useSplashDismiss();
  const holdSplash = !fontsLoaded || splashHeld;

  useEffect(() => {
    const timer = setTimeout(() => setSplashHeld(false), splashMinimumMs);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <View
          style={styles.root}
          importantForAccessibility={holdSplash || splash.mounted ? 'no-hide-descendants' : 'auto'}
        >
          <LoginScreen />
        </View>
        {splash.mounted ? <SplashScreen fading={!holdSplash} onFaded={splash.dismiss} /> : null}
      </View>
    </SafeAreaProvider>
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
