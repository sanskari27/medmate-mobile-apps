import { configuredApiBaseUrl } from '../config/env';
import { createAuthApi } from '../features/auth/api/auth.api';
import type { AppExtra } from '../features/auth/store/auth.slice';

export function defaultExtra(): AppExtra {
  return { authApi: createAuthApi(configuredApiBaseUrl()) };
}
