import { configureStore } from '@reduxjs/toolkit';

import type { AppExtra } from '../features/auth/store/auth.slice';
import { rootReducer, type RootState } from './root.reducer';

export function createAppStore(extra: AppExtra, preloadedState?: RootState) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({ thunk: { extraArgument: extra } }),
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
