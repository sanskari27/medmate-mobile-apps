# Architecture

```
apps/<appName>                 Expo application, created by create-app
packages/theme                 @medmate/theme
packages/base-components       @medmate/base-components
tools/workspace                @medmate/workspace-tools
```

`apps/` stays empty until `pnpm create-app` runs. Do not copy an Expo app in by hand. The generator is what writes the bundle id, EAS profiles, and coverage gate.

## Dependency direction

- Apps depend on `@medmate/theme` and `@medmate/base-components`.
- `@medmate/base-components` depends on `@medmate/theme` and on React Native peers.
- Packages do not depend on apps.
- `@medmate/workspace-tools` reads and writes app and package files. It is not imported by apps.

Packages expose TypeScript source (`main`, `react-native`, `source`). Metro transpiles them. There is no `dist` build.

Nx project names: `theme`, `base-components`, `workspace`, and `<appName>` once an app exists. `@nx/expo` infers `start`, `run-ios`, `run-android`, `export`, `prebuild`, `build`, and `submit` for projects that depend on `expo`.

Shared libraries are tagged `type:ui`. Tools are tagged `type:tool`. Apps are tagged `type:app`.

## App source

Expo config stays at the app root (`app.config.ts`, `package.json`, `eas.json`, `identity.json`). `package.json` `main` is `src/index.ts`, which registers the root component. Screens and logic live under `src/`:

```
src/
  app/                  App.tsx, navigation, providers, configuration
  features/<feature>/   api, components, screens, hooks, store, schemas, types, utils
  shared/               components, hooks, utils, constants, types, validators, styles
  store/                slices, middleware, selectors, listeners, root reducer
  services/             api, storage, location, notifications, permissions, analytics, network
  hooks/  config/  constants/  types/  utils/
```

`create-app` writes this tree with an empty module file in each folder. Feature screens are added per app. A screen or control is a folder of `Name.tsx`, `Name.styles.ts`, `Name.test.tsx`, and `index.ts`.

`pharmacycustomer` opens on a forest splash (split MedMate wordmark, gold pulse, "Care · delivered in minutes", and "Made in Bengaluru") for at least 1000ms, and until Outfit has loaded and the saved session is restored. The splash then fades out. The app fills `features/auth` from the onboarding login and OTP frames. Login shows the split wordmark, three medicine cards, and promises for delivery, licensed pharmacies, and a doctor, then the mobile number. The whole login page scrolls together when the keyboard is open, so the number field stays reachable. The code step is 6 digits because pharmacy-server `Secrets.otpCode` is 6 digits. That screen uses a forest header with a back control, the SMS destination, and a control to change the number, then a white sheet with six boxes, a ten-minute expiry, resend after 30 seconds, and a safety note. The code field accepts a system one-time-code fill, and a MedMate login SMS is read down to its 6-digit code. The requests are:

- `POST /auth/otp/send` with `accountType: "customer"` and `purpose: "login"`
- `POST /auth/otp/verify` with the same fields plus `code`
- `POST /auth/refresh` with `refreshToken` on launch, one minute before the access token expires, and when the app becomes active after that time
- `POST /auth/sign-out` with `refreshToken`

Login, the code step, terms, the address picker, and the account are native stack screens. A forward step slides in from the right. Changing the number pops back to the number screen. Signing out slides back to it as well. The address form slides in over the saved-address list. A new customer account is created when the code is accepted. The shopper then sees Terms and Conditions before an address: age confirmation is required, and offers stay off unless ticked. Declining signs them out. Accepting terms always opens the address picker, including when a delivery address is already selected. Home opens after the shopper confirms one. A session restored on launch skips terms, then loads delivery addresses. Home opens when one address is already selected. Home is a tab shell with Cart and Chat beside it. Home and Cart sit in a floating white pill, and the selected one uses a mint fill. Dosage stays in that pill between Cart and Chat, but it is a button: it pushes the health and family stack and does not select a tab. Chat is a separate forest button with a gold icon. Cart and Chat are titles only. The health and family stack holds the dosage reminder, add medicine, schedule from a prescription, the family list, and a family member. Those screens hide the pill. Back uses the top bar and pops the stack. A person chip filters the reminder. Everyone clears that filter. Add opens a new family member. Add medicine opens a schedule, and a medicine row opens that schedule for edit. Refill opens the search screen with that medicine’s name filled in when the medicine has a product. An earlier day reloads that day's doses. Family Schedule opens the reminder for that person. The pencil opens that person for edit. The latest open prescription opens schedule-from-prescription. An empty prescription list stays on that screen. Home scrolls as one page under a forest header. The top row stays fixed: the MedMate wordmark, the selected address in small type directly under it, the wallet balance from `GET /api/v1/customer/wallet`, notifications, and the first letter of the account email. When the account has no email, that letter stays P. A missing or unreadable wallet leaves the balance blank. The rest of that header scrolls away with the page: a static delivery line of 32–47 min, search, and category chips. Offer slides are the active coupons from `GET /api/v1/coupons`. A refused or unreadable coupon list leaves those slides empty, and the last slide is always the request to source a medicine. App sections follow on the page background as titled blocks, such as Health and wellness and Personal and family care. Each block is a four-column grid of its categories. A category shows its first image in a mint tile. The section image and banner stay on the record. Pharmacies near that address appear only when they accept online orders. Each card shows initials, the place and distance, a delivery time of 15 minutes for the first kilometre plus 5 minutes for every kilometre after that, and the delivery fee returned by the nearby API. That fee is free within 3 km and ₹20 beyond. The closest card is marked fastest. See all opens the pharmacies list on a stack over the tabs. The Pharmacies near you title stays at the top of that list, on the forest header with the search field. The nearest store with no delivery fee, and the nearest store open all night, each get a highlight when one exists. A closed store is tagged Closed, and a store closing within 30 minutes is tagged Closes soon. When no licensed store delivers to the address, the list says none are nearby. The list uses the same nearby pharmacies, including the drug licence, the pharmacist, whether the store is closed, and the time it closes. Search filters that list. Open now, under 20 minutes, within 1 km, and no delivery fee narrow it further. A card does not open a store. The address under the wordmark opens the address picker. Search opens a search screen with an empty field. Before a query, that screen offers popular searches. A name of two letters or more looks up the catalogue after typing pauses. The screen already on display stays in place while that lookup runs, and the filter row keeps its height, so the page does not jump. Results can be narrowed to medicines that need no prescription, medicines that need one, and nearby listings at least 15% under the marked price. A chip appears only when the current results include a match, and it shows how many match. Sort orders that same list by relevance, name, price, or discount. Refill opens the same screen with the medicine name already filled in. A category chip other than All opens the category listing for that label. All only selects the chip. A category tile opens the same listing for that category name. The listing reads `GET /api/v1/customer/catalog` with `category`, `page`, and `size`, and keeps requesting the next page until every match is loaded. Recommended keeps the server order. Price low to high and price high to low reorder that list. Each card shows the pack, the selling price, a struck marked price when one is higher, and the same 32–47 min window as the home header. Pressing the card opens the product page. The add control does not add it yet. The count is the catalog total. Other health stores are the remaining app-section categories, and choosing one loads that category. A category with no matches says the list is empty. A refused or unreadable catalog leaves a retry. The wallet, notifications, profile, a coupon banner, the source request, and a pharmacy card do not open another screen. Otherwise the shopper picks a saved address or adds one. Delivery is Bengaluru pincodes starting with 560. The address form shows the service note when the pinned spot is outside those pincodes. The address form pins the spot on a large OpenStreetMap that scrolls with the rest of the screen. A Detect location button on the map uses the foreground location while the app is open. Latitude and longitude are required. Moving the pin reads the city and pincode from OpenStreetMap, and those values are saved without showing city or pincode fields. The shopper types a landmark. Saving a new address selects it for delivery. The access token, refresh token, and account are kept in the device secure store (`expo-secure-store`). While the shopper is signed in, the app refreshes that session one minute before the access token expires, and again if the app becomes active after that moment, so an idle screen does not end the session. A refresh the server refuses signs them out. A refresh that does not reach the server is tried again 30 seconds later. `EXPO_PUBLIC_API_URL` overrides the API origin. When it is unset, the app calls `http://127.0.0.1:8080`, the local Bruno origin. PIN login is only for an approved pharmacy, so a `pin` response stays on the number screen with an error.

Address requests use the customer access token:

- `GET /api/v1/customer/addresses`
- `POST /api/v1/customer/addresses`
- `PATCH /api/v1/customer/addresses/{id}`
- `POST /api/v1/customer/addresses/{id}/select`
- `GET /api/v1/customer/app-sections`. Each record is a section with a title, position, image, banner, and categories. A category has a name, a position, and one or more images.
- `GET /api/v1/customer/pharmacies/nearby` with `latitude` and `longitude`. Each pharmacy includes the drug licence, pharmacist, opening hours, whether it is closed now, the close time, a delivery charge, the logo image when one is stored, and whether it is open all night. The charge is 0.00 at 3 km or nearer and 20.00 beyond. Open all night means every day runs from 00:00 to 23:59.
- `GET /api/v1/coupons`
- `GET /api/v1/customer/wallet`
- `GET /api/v1/customer/family`, `POST /api/v1/customer/family`, `GET /api/v1/customer/family/{id}`, `PATCH /api/v1/customer/family/{id}`
- `GET /api/v1/customer/dosage` with optional `memberId` and `date`. Times are Asia/Kolkata. The board is the selected day, today's progress, the week, low stock, and doses grouped into morning, afternoon, evening, and night.
- `POST /api/v1/customer/dosage/doses/{id}/taken`, `POST /api/v1/customer/dosage/doses/{id}/skipped`, `POST /api/v1/customer/dosage/doses/{id}/pending`. Taken subtracts stock. Skip does not. Pending restores stock after taken.
- `POST /api/v1/customer/medicines`, `GET /api/v1/customer/medicines/{id}`, `PATCH /api/v1/customer/medicines/{id}`
- `GET /api/v1/customer/catalog` with `q` looks up a medicine name. The same route with `category`, `page`, and `size` lists one category. `category` matches a drug or FMCG segment, ignoring case. Each item includes the catalogue price, an image link when one is stored, whether a prescription is required, the marketer, pack, form, and composition when the catalogue has them, and the nearby online marked price and selling price when a pharmacy lists it. A catalogue product can be refilled.
- `GET /api/v1/customer/catalog/{productId}` reads one in-stock product. The body includes the catalogue copy (introduction, how to use, safety, questions, images), every nearby pharmacy that lists it with that pharmacy’s price, delivery charge, licence, pharmacist, city, and close time, and up to eight similar products from the same category. A missing or unstocked product is not found. Opening a search result or a category product shows this page. Nearby pharmacies are compared by price, distance, and delivery fee, and the lowest price is marked. Questions open as accordions. Adding it to the cart is not wired yet.
- `PUT /api/v1/customer/cart/lines` with `productId` and `qty` refills a scheduled medicine.
- `GET /api/v1/customer/prescriptions`, `GET /api/v1/customer/prescriptions/{id}`, `POST /api/v1/customer/prescriptions/{id}/schedules`. Confirming a line creates the medicines and marks the line scheduled. This app does not write prescriptions.
