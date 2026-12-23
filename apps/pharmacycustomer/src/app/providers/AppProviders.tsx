import { useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MotionProvider, ThemeProvider } from '@medmate/base-components';
import { lightTheme } from '@medmate/theme';

import { defaultExtra } from '../../store/extra';
import { createAppStore } from '../../store/store';

export function AppProviders({ children }: { children: ReactNode }) {
  const [store] = useState(() => createAppStore(defaultExtra()));
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={lightTheme}>
        <MotionProvider>
          <Provider store={store}>{children}</Provider>
        </MotionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
