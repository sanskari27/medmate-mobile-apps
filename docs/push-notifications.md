# Push notifications

The customer and rider apps register a Firebase Cloud Messaging token with pharmacy_server. The server sends a visible notification plus a `type` and `id` when an order, prescription, medicine request, or rider review changes.

The Firebase project is the existing Google Cloud project **Namma Medmate**.

|                |                                                            |
| -------------- | ---------------------------------------------------------- |
| Project id     | `namma-medmate`                                            |
| Project number | `24246363369`                                              |
| Sender         | `medmate-fcm-sender@namma-medmate.iam.gserviceaccount.com` |
| Role           | Firebase Cloud Messaging API Admin                         |

| App      | Android package               | iOS bundle id                 | EAS project                          |
| -------- | ----------------------------- | ----------------------------- | ------------------------------------ |
| Customer | `in.medmate.pharmacycustomer` | `in.medmate.pharmacycustomer` | `@medmateindiatech/pharmacycustomer` |
| Rider    | `in.medmate.pharmacyrider`    | `in.medmate.pharmacyrider`    | `@medmateindiatech/pharmacyrider`    |

Both iOS apps use Apple team `NYZKB578C4`.

## What is already in place

- Firebase and the Firebase Cloud Messaging HTTP v1 API are enabled on `namma-medmate`.
- The four Android and iOS apps are registered. Local `google-services.json` and `GoogleService-Info.plist` files sit in each app directory and are gitignored. `app.config.ts` uses those files, or `GOOGLE_SERVICES_JSON` / `GOOGLE_SERVICE_INFO_PLIST` when EAS supplies a file path.
- Those two file variables are set on the `development`, `preview`, and `production` environments of both EAS projects.
- The sender key is in the local Spring properties file `.secrets/pharmacy_server.env` as `MEDMATE_FCM_CREDENTIALS_JSON`, and the same variable is in the production env file the pharmacy_server container reads. The running container keeps its old environment until the next deploy recreates it.

When the variable is empty, the server logs the push and does not call Google. Customer pushes are sent only after the shopper turns notifications on in Privacy. Rider pushes are registered after sign-in, once the phone grants notification permission. Both apps skip FCM on iOS. The personal team on this Mac cannot sign the Push entitlement, so `getToken()` cannot succeed there. Android still registers a token.

A development, preview, or production build is required. Expo Go cannot receive these pushes.

iOS links Firebase as static frameworks. Both apps set `expo-build-properties` `ios.useFrameworks` to `static` and force static linking for `RNFBApp` and `RNFBMessaging`. Without that, `pod install` fails because the Swift pod `FirebaseCoreInternal` cannot import `GoogleUtilities`.

## Still required before iOS delivery

Android can send with the setup above. iOS cannot until Apple push is connected:

1. In Apple Developer, enable Push Notifications on both App IDs.
2. Create one APNs auth key (`.p8`) and keep the Key ID. Team ID is `NYZKB578C4`.
3. In Firebase project settings, Cloud Messaging, upload that `.p8` for each iOS app.

There is no `.p8` on this machine, and the Firebase CLI cannot create an Apple key. One key covers sandbox and production.

## After Play Store and App Store deployment

Check these once the first store build is uploaded. FCM matches the package name and the device token. A store signing key that Firebase has never seen does not block a normal alert, but the binary still has to have been built with the Firebase files and the Apple push capability.

### Android, both apps

- The Play package must stay `in.medmate.pharmacycustomer` or `in.medmate.pharmacyrider`. A new package is a new Firebase Android app.
- The production AAB must come from an EAS `production` build made after `GOOGLE_SERVICES_JSON` was set. A build from before that file variable has no Firebase config and will not register a token.
- Play App Signing uses Google's app signing key, which is different from the EAS upload key. After the first upload, open Play Console, App integrity, App signing, and copy the **App signing key certificate** SHA-1 and SHA-256 into Firebase project settings for that Android app. Do the same for the upload key if a local or internal build should also talk to Google. FCM delivery itself does not read the SHA. Google Sign-In and Play Integrity do.
- On Android 13 and later the shopper or rider must allow notifications. The customer app also registers a token only when Privacy notifications are on. Confirm that permission is declared in the Play Console data and permission forms.

## Rider order overlay

While a rider is online, a new offer is drawn in the same bottom sheet used inside the app. On Android, if the app is not on screen, that sheet is also drawn over other apps. The rider allows this once from system settings (“Display over other apps”) the first time they go online. Accept brings MedMate forward. Decline leaves them in the app they were using, and shows the next offer on the same overlay when the server has one. Without that permission, Android falls back to a heads-up notification. Opening the app removes the overlay and shows the in-app sheet. iOS keeps the local notification until a paid Apple team can sign push.

### iOS, both apps

- The App Store bundle id must stay the same as the Firebase iOS app.
- The store provisioning profile must include Push Notifications. In EAS credentials, the production profile should show that capability. A binary built before the capability was added will not obtain a device token.
- The uploaded binary's entitlements must contain `aps-environment` set to `production`. EAS development and preview builds use `development`. The Apple team on this Mac, `NYZKB578C4` (“Mr Sanskar”), is a personal team and cannot create a development profile with Push Notifications. Local `expo run:ios` therefore signs with team `BB7X872B8B` and leaves `aps-environment` out. `getToken()` on that binary fails with `no valid aps-environment entitlement string` until a paid Apple Developer team enables Push on the App ID. A production token sent with a missing APNs key is dropped by Apple.
- Upload the `.p8` before the first TestFlight or App Store push test. Send one real notification to a TestFlight install, not only to a debug build.
- Visible alerts are what the server sends. The apps do not enable background remote notifications, so a data-only silent push would not wake the app. Keep a title and body on every message.

### Server

- Confirm `MEDMATE_FCM_CREDENTIALS_JSON` is present in the production container after the next deploy (`docker compose up -d` from `apps/pharmacy_server/.medmate` recreates it). Until that recreate, the current process still has the previous environment and will log pushes instead of sending them.
- Rotate the sender key by creating a new JSON key, replacing the variable in both secret files, recreating the container, then deleting the old key. Do not commit either file.
- Customer sends stay off until that account's privacy flag `notifications` is true.
