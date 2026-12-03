import { Platform } from 'react-native';

const LOCAL_API = 'http://127.0.0.1:8080';

export function apiBaseUrl(env: string | undefined): string {
  const value = env?.trim() ?? '';
  if (!value) return LOCAL_API;
  if (value.endsWith('/')) return value.slice(0, -1);
  return value;
}

export function configuredApiBaseUrl(): string {
  return apiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
}

export function googleMapsApiKey(env: string | undefined): string {
  return env?.trim() ?? '';
}

export function configuredAndroidGoogleMapsApiKey(): string {
  return googleMapsApiKey(process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID);
}

export function configuredIosGoogleMapsApiKey(): string {
  return googleMapsApiKey(process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS);
}

/** Platform Maps / Geocoding key for the running OS. */
export function configuredGoogleMapsApiKey(
  platform: string = Platform.OS,
): string {
  if (platform === 'ios') return configuredIosGoogleMapsApiKey();
  return configuredAndroidGoogleMapsApiKey();
}
