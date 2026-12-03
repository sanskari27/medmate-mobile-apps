# Google Maps (pharmacy customer)

The address pin map uses `react-native-maps` (Google on Android, Apple Maps on iOS until a native Google iOS build). City and pincode come from `expo-location` reverse geocoding (device geocoder), not the Google Geocoding HTTP API — app-restricted Maps SDK keys cannot call that API from JavaScript.

Detect location asks for foreground permission before it reads a position. A denial, or location services that are off, leaves the pin where it is. The Android read does not open the system location-accuracy dialog. That dialog crashes the app when the network location provider is off. The installed app has to include the `expo-location` plugin (coarse and fine location). A Metro reload does not add a missing native permission.

## Env

In `apps/pharmacycustomer/.env` (not committed), use separate keys:

```bash
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID=your_android_key_here
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS=your_ios_key_here
```

`app.config.ts` passes each into the `react-native-maps` config plugin (`androidGoogleMapsApiKey` / `iosGoogleMapsApiKey`). Pin city/pincode lookup does not need these keys.

## Create the API keys

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Enable billing on the project.
3. **APIs & Services → Library** — enable:
   - **Maps SDK for Android**
   - **Maps SDK for iOS**
4. Create **two** API keys (Credentials → Create credentials → API key).
5. Restrict each key:
   - **Android key**
     - API restrictions: Maps SDK for Android
     - Application restrictions: Android apps, package `in.medmate.pharmacycustomer`, plus the keystore SHA-1 (EAS Credentials or Play App Signing)
   - **iOS key**
     - API restrictions: Maps SDK for iOS
     - Application restrictions: iOS apps, bundle id `in.medmate.pharmacycustomer`
6. Put both values in `.env` as above.

## Native rebuild

Adding `react-native-maps` changes native code. **Expo Go cannot show Google Maps with your keys** (blank map). Use a development client or preview build.

From `apps/pharmacycustomer`:

```bash
# Local device / simulator (reads .env for the Maps plugin)
pnpm exec expo run:ios --device
pnpm exec expo run:android
```

Or EAS (`.env` is gitignored — set project env/secrets for the Maps keys):

```bash
eas env:create --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID --value YOUR_ANDROID_KEY --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS --value YOUR_IOS_KEY --environment preview --visibility plaintext
eas build --profile preview --platform all
```

Repeat for `development` / `production` environments as needed. Metro reload alone or an older APK will not pick up the Maps SDK or keys.

On iOS the pin map uses Apple Maps for now (Google on iOS needs a native binary with `GMSApiKey`). Android uses Google Maps. After you ship a native/EAS build with the iOS key, switch iOS to `PROVIDER_GOOGLE` in `PinMap.tsx`.
