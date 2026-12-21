# MedMate mobile apps

This repository is the monorepo for MedMate React Native apps.

| Guide                                                       | What it covers                                           |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| [Getting started](getting-started.md)                       | Install, scripts, and the pnpm linker                    |
| [Google Maps](google-maps.md)                               | API key, Geocoding, and native rebuild                   |
| [Architecture](architecture.md)                             | Workspaces, dependency direction, Nx                     |
| [Pharmacy customer account](pharmacy-customer-account.md)   | Profile, privacy, and orders still to add                |
| [Pharmacy customer cart](pharmacy-customer-cart.md)         | Checkout cart, stacks, COD place order                   |
| [Pharmacy CRM API migration](pharmacy-crm-api-migration.md) | Customer and rider contracts against pharmacy_crm_server |
| [Theme](theme.md)                                           | Tokens, dark palette, NativeWind preset                  |
| [Base components](base-components.md)                       | Shared controls and what stays in each app               |
| [Creating an app](creating-an-app.md)                       | `create-app` and the files it writes                     |
| [Identity](identity.md)                                     | `in.medmate.<appName>` and display names                 |
| [EAS](eas.md)                                               | Build profiles and store submit                          |
| [Push notifications](push-notifications.md)                 | FCM for the customer and rider apps                      |
| [Versioning](versioning.md)                                 | Version and build-number bumps                           |
| [Quality gates](quality-gates.md)                           | Lint, types, format, hooks, CI                           |
| [Testing](testing.md)                                       | Jest and the 100% coverage gate                          |
| [NativeWind](nativewind.md)                                 | Tailwind 3 preset and class names                        |
| [Cursor](cursor.md)                                         | Rules and commands                                       |

SDK pin: Expo SDK 55, React Native 0.83, React 19.2, NativeWind 4.2 (Tailwind CSS 3). Hermes v1 is not enabled.
