import { configuredApiBaseUrl } from '../config/env';
import { createAuthApi } from '../features/auth/api/auth.api';
import type { AppExtra } from '../features/auth/store/auth.slice';
import { secureSessionStore } from '../services/storage/secure-session';

export function defaultExtra(): AppExtra {
  return {
    authApi: createAuthApi(configuredApiBaseUrl()),
    sessionStore: secureSessionStore,
  };
}
