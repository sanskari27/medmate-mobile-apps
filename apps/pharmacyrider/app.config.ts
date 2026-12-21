import { existsSync } from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist, type ConfigPlugin } from 'expo/config-plugins.js';

import identity from './identity.json' with { type: 'json' };
import version from './version.json' with { type: 'json' };

/** `brand.forest`. Expo evaluates this file in Node and cannot import the theme package. */
const splashBackground = '#1B3D29';

/** This Mac's Apple team is personal and cannot sign Push. EAS profiles include it. */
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
    },
    android: {
      package: identity.bundleId,
      versionCode: version.androidVersionCode,
      permissions: [
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
        'android.permission.CAMERA',
        'android.permission.POST_NOTIFICATIONS',
        'android.permission.SYSTEM_ALERT_WINDOW',
      ],
      ...(androidServices ? { googleServicesFile: androidServices } : {}),
    },
    plugins: [
      'expo-font',
      [
        'expo-image-picker',
        {
          cameraPermission: 'MedMate uses the camera for your rider selfie.',
        },
      ],
      ['expo-secure-store', { faceIDPermission: false }],
      [
        'expo-notifications',
        {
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
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'MedMate uses your location to find deliveries near you while you are online.',
          locationAlwaysAndWhenInUsePermission:
            'MedMate uses your location while you are online, including when the app is in the background, so deliveries can reach you.',
          locationAlwaysPermission:
            'MedMate uses your location while you are online, including when the app is in the background, so deliveries can reach you.',
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
        },
      ],
    ],
    extra: {
      eas: {
        projectId: 'c8998aea-cc8d-4dcb-b101-4a4e407d169b',
      },
    },
  };
};
