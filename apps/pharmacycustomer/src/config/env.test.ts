import { Platform } from 'react-native';

import {
  apiBaseUrl,
  configuredAndroidGoogleMapsApiKey,
  configuredApiBaseUrl,
  configuredGoogleMapsApiKey,
  configuredIosGoogleMapsApiKey,
  googleMapsApiKey,
} from './env';

describe('apiBaseUrl', () => {
  it('uses the local pharmacy server when the override is blank', () => {
    expect(apiBaseUrl(undefined)).toBe('http://127.0.0.1:8080');
    expect(apiBaseUrl('   ')).toBe('http://127.0.0.1:8080');
  });

  it('trims a trailing slash', () => {
    expect(apiBaseUrl('http://example.com/')).toBe('http://example.com');
    expect(apiBaseUrl('http://example.com')).toBe('http://example.com');
  });

  it('reads EXPO_PUBLIC_API_URL', () => {
    const previous = process.env.EXPO_PUBLIC_API_URL;
    process.env.EXPO_PUBLIC_API_URL = 'http://example.com/';
    expect(configuredApiBaseUrl()).toBe('http://example.com');
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = previous;
  });
});

describe('googleMapsApiKey', () => {
  it('trims the key and treats a blank value as missing', () => {
    expect(googleMapsApiKey(undefined)).toBe('');
    expect(googleMapsApiKey('   ')).toBe('');
    expect(googleMapsApiKey(' maps-key ')).toBe('maps-key');
  });

  it('reads separate Android and iOS keys', () => {
    const previousAndroid = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID;
    const previousIos = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS;
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID = ' android-key ';
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS = ' ios-key ';
    expect(configuredAndroidGoogleMapsApiKey()).toBe('android-key');
    expect(configuredIosGoogleMapsApiKey()).toBe('ios-key');
    expect(configuredGoogleMapsApiKey('android')).toBe('android-key');
    expect(configuredGoogleMapsApiKey('ios')).toBe('ios-key');
    expect(configuredGoogleMapsApiKey()).toBe(Platform.OS === 'ios' ? 'ios-key' : 'android-key');
    if (previousAndroid === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID;
    else process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID = previousAndroid;
    if (previousIos === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS;
    else process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS = previousIos;
  });
});
