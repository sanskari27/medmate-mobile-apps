import { createAddressApi } from '../features/address/api/address.api';
import { createAuthApi } from '../features/auth/api/auth.api';
import { createCareApi } from '../features/care/api/care.api';
import { createHomeApi } from '../features/home/api/home.api';
import { createProfileApi } from '../features/profile/api/profile.api';
import { configuredApiBaseUrl } from '../config/env';
import { createDoseAlarmService } from '../services/notifications';
import { secureSessionStore } from '../services/storage/secure-session';
import type { AppExtra } from '../features/auth/store/auth.slice';

export function defaultExtra(): AppExtra {
  const baseUrl = configuredApiBaseUrl();
  return {
    authApi: createAuthApi(baseUrl),
    addressApi: createAddressApi(baseUrl),
    homeApi: createHomeApi(baseUrl),
    careApi: createCareApi(baseUrl),
    profileApi: createProfileApi(baseUrl),
    sessionStore: secureSessionStore,
    doseAlarms: createDoseAlarmService(),
  };
}
