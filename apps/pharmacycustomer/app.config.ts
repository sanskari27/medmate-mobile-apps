import { existsSync } from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist, type ConfigPlugin } from 'expo/config-plugins.js';

import identity from './identity.json' with { type: 'json' };
import version from './version.json' with { type: 'json' };

/** `brand.forest`. Expo evaluates this file in Node and cannot import the theme package. */
const splashBackground = '#1B3D29';

/** Local `expo run:ios` signs with a wildcard profile, which rejects Push. EAS profiles include it. */
const stripLocalPush: ConfigPlugin = (config) => {
  if (process.env.EAS_BUILD === 'true') return config;
  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['aps-environment'];
    return mod;
  });
};

function servicesFile(envName: string, localName: string): string | undefined {
  const fromEnv = process.env[envName];
  if (fromEnv && existsSync(fromEnv)) return fromEnv;
  return existsSync(localName) ? localName : undefined;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosServices = servicesFile('GOOGLE_SERVICE_INFO_PLIST', './GoogleService-Info.plist');
  const androidServices = servicesFile('GOOGLE_SERVICES_JSON', './google-services.json');
  return {
    ...config,
    owner: 'medmateindiatech',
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
      ...(iosServices ? { googleServicesFile: iosServices } : {}),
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
        'android.permission.POST_NOTIFICATIONS',
      ],
      ...(androidServices ? { googleServicesFile: androidServices } : {}),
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
          mode: process.env.EAS_BUILD_PROFILE === 'production' ? 'production' : 'development',
        },
      ],
      [
        'expo-build-properties',
        {
          ios: {
            useFrameworks: 'static',
            forceStaticLinking: ['RNFBApp', 'RNFBMessaging'],
          },
        },
      ],
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      stripLocalPush as unknown as NonNullable<ExpoConfig['plugins']>[number],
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
  };
};
