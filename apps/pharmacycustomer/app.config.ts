import type { ConfigContext, ExpoConfig } from 'expo/config';

import identity from './identity.json' with { type: 'json' };
import version from './version.json' with { type: 'json' };

/** `brand.forest`. Expo evaluates this file in Node and cannot import the theme package. */
const splashBackground = '#1B3D29';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: identity.displayName,
  slug: identity.appName,
  scheme: `medmate-${identity.appName}`,
  version: version.version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  splash: {
    backgroundColor: splashBackground,
  },
  ios: {
    bundleIdentifier: identity.bundleId,
    buildNumber: version.iosBuildNumber,
    supportsTablet: false,
    appleTeamId: 'NYZKB578C4',
    infoPlist: {
      LSApplicationQueriesSchemes: [
        'amazonpay',
        'upi',
        'credpay',
        'bhim',
        'paytmmp',
        'phonepe',
        'tez',
        'navipay',
        'mobikwik',
        'myairtel',
        'popclubapp',
        'super',
        'kiwi',
        'simplypayupi',
        'whatsapp',
      ],
    },
  },
  android: {
    package: identity.bundleId,
    versionCode: version.androidVersionCode,
    permissions: [
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
    ],
  },
  plugins: [
    'expo-font',
    ['expo-secure-store', { faceIDPermission: false }],
    [
      'expo-image-picker',
      {
        cameraPermission: 'MedMate uses the camera to photograph a prescription.',
      },
    ],
    'expo-document-picker',
    'expo-sharing',
    '@react-native-community/datetimepicker',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'MedMate uses your location to pin the delivery spot for the rider while the app is open.',
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
      },
    ],
    [
      'expo-notifications',
      {
        enableBackgroundRemoteNotifications: false,
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID,
        iosGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS,
      },
    ],
  ],
  extra: {
    eas: {
      projectId: '244950f9-f864-475a-8163-a941f5730b20',
    },
  },
});
