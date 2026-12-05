# EAS

Each app owns an `eas.json` next to its `package.json`. Profiles:

| Profile       | Purpose                            |
| ------------- | ---------------------------------- |
| `development` | Dev client, internal distribution  |
| `preview`     | Internal distribution, Android APK |
| `production`  | Store build                        |

`autoIncrement` is `false` on every profile. `cli.appVersionSource` is `local`, so EAS reads `expo.version`, `ios.buildNumber`, and `android.versionCode` from `app.config.ts`, which reads `version.json`. Bump those with the repo scripts in [Versioning](versioning.md). Do not turn auto-increment back on or the local counter and EAS will diverge.

`submit.production` is an empty profile. Store credentials stay in EAS, not in git.

`development`, `preview`, and `production` set `EXPO_PUBLIC_API_URL` in `eas.json`. EAS does not upload a gitignored `.env`, so a cloud build without that value falls back to `http://127.0.0.1:8080` and the installed app fails every request. Local runs still read `.env`.

Google Maps keys (`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID` / `_IOS`) stay out of `eas.json`. Set them with `eas env:create` for each EAS environment, or they will be missing from cloud builds (see [Google Maps](google-maps.md)).

Firebase config files are the same kind of secret. `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST` are already set for both apps. The checks after the first Play Store and App Store upload are in [Push notifications](push-notifications.md).

Typical commands, from the app directory:

```bash
eas init
eas build --profile development --platform all
eas build --profile preview --platform all
eas build --profile production --platform all
eas submit --profile production --platform all
```

Every profile uses the same bundle id from `identity.json`. Hermes v1 is not enabled.
