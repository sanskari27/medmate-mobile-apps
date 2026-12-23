import { useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MotionProvider, ThemeProvider } from '@medmate/base-components';
import { darkTheme, lightTheme } from '@medmate/theme';

import { applyThemeChoice, savedThemeChoice } from '../../services/storage/theme-choice';
import { defaultExtra } from '../../store/extra';
import { createAppStore } from '../../store/store';

export function AppProviders({ children }: { children: ReactNode }) {
  const [store] = useState(() => {
    applyThemeChoice(savedThemeChoice());
    return createAppStore(defaultExtra());
  });
  const scheme = useColorScheme();
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={scheme === 'dark' ? darkTheme : lightTheme}>
        <MotionProvider>
          <Provider store={store}>{children}</Provider>
        </MotionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
