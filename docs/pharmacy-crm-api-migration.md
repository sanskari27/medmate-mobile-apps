# Pharmacy CRM API compatibility migration

Customer (`pharmacycustomer`) and rider (`pharmacyrider`) call the live `pharmacy_crm_server` contracts. The Java controllers are the source of truth. Success is still `{ success, data, message, code }`. Both apps unwrap `data`.

Apps default to `http://127.0.0.1:8080` through `EXPO_PUBLIC_API_URL`. The local CRM server listens on **8082**. Current app `.env` files point at `https://pharmacy-crm.medmate.in`.

## Counts

|                                          | Customer                                                                                                                         | Rider                                                               |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Consumed HTTP/WebSocket operations       | 47 REST paths plus `/support/stream`                                                                                             | 30                                                                  |
| Routes remapped or reparsed in this pass | checkout, tracking, nearby, shelf, catalog, coupons, address select, push/sign-out empty, medicine-request read, category browse | offer poll/hydrate, deny, active trip, payment, deliver, work rates |
| Backend edits                            | cart prescription attach, public category browse, shelf `category`/`image`, cart add for inventory-only products                 | none                                                                |

## Live verification (21 Dec 2026)

Local server: `http://127.0.0.1:8082`. Production: `https://pharmacy-crm.medmate.in`. Production signed-in calls used OTP sessions for customer and rider `7546027568`. Responses below are the live bodies, not fixtures. App parsers accepted the production bodies listed here.

| Call                                                                 | Result                                                                                                                                                                                                |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /actuator/health`                                               | **Verified.** Local and production 200 `{ status: "UP" }`.                                                                                                                                            |
| `GET /v3/api-docs`                                                   | **Verified.** Production 215 paths. Search accepts `category`, `page`, and `size`. Cart prescription is present.                                                                                      |
| `GET /api/search?q=para&limit=3`                                     | **Verified.** Production 200 `{ drug, fmcg }`. The first 15s probe timed out; the retry returned in 0.8s.                                                                                             |
| `GET /api/search?category=Pain Relief&page=1&size=100`               | **Verified** on production: 200 `{ drug, fmcg, page, size, total: 5784 }`. Collecting every page took 58 requests and 33s. Category listing loads one page at a time.                                 |
| `GET /api/products/DRS000012`                                        | **Verified** on production. `parseProduct` accepted the live `data`. Offers and similar stay empty.                                                                                                   |
| Signed-in customer profile, privacy, addresses, wallet, nearby, cart | **Verified** on production. Nearby returned 4 Bengaluru-named pharmacies. Shelf items include `category` and `image`.                                                                                 |
| Cart connecting flow                                                 | **Verified** on production with shelf item `DRS152382`. Checkout placed COD order `bf74bc79-b9d3-4fc5-b616-f0e01573a09a`. Search hit `DRS000012` added but stayed `available: false` with `NO_STACK`. |
| `PUT /api/v1/customer/cart/prescription`                             | **Verified** on production. A pending upload id attached.                                                                                                                                             |
| `GET /api/v1/customer/prescription-uploads/{id}/file`                | Existing uploads `4d0780bd-…` and `4ff60753-…` returned 404 `Prescription was not found`. A newly uploaded PNG returned 200.                                                                          |
| Orders, tracking, family, dosage, uploads, requests, support         | **Verified** on production. Tracking returned `{ order, rider: null }` while the order stayed `CONFIRMATION_PENDING`. `/support/stream` upgraded with 101.                                            |
| Rider profile, work rates, orders, poll, presence                    | **Verified** on production GET/poll. Profile `incomplete`. Presence online 409 `Rider is not approved`. Location 403. Poll `{ offer: null }`. Orders `[]`.                                            |
| Rider trip actions                                                   | **Not Verified.** This rider is not approved, so the placed order was not offered. Approve, deny, arrived, payment, deliver, and parcel-photo returned 404 `Order was not found`.                     |

## Customer matrix

| App call                                                    | Live contract                                                              | Status                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `POST /auth/otp/send`, `/verify`, `/refresh`                | unchanged                                                                  | Production OTP sign-in and refresh **Verified**.                                                   |
| `POST /auth/sign-out`                                       | 200 `ApiResponse.ok(null)`                                                 | Client `empty` accepts 200.                                                                        |
| `GET/POST /api/v1/customer/addresses`, `PATCH .../{id}`     | select is `PATCH { selected: true }`                                       | Remapped. Local list **Verified**.                                                                 |
| `GET /api/v1/customer/app-sections`                         | published sections                                                         | Local 200. Home chips stay marketing names.                                                        |
| `GET /api/v1/customer/pharmacies/nearby`                    | selected address on the server                                             | Query lat/lng dropped. Missing licence, hours, and fee stay hidden. Local **Verified**.            |
| `GET /api/v1/customer/pharmacies/{id}/catalog`              | `{ items, page, size, total }` plus `category` and `image`                 | Production **Verified**. Shelf items include both fields.                                          |
| `GET /api/v1/customer/pharmacies/{id}/coupons`              | customer coupon list with `banner`                                         | Home shows the banner. A relative url is rooted on the API host. A missing banner skips the image. |
| `GET /api/v1/coupons`                                       | staff platform list                                                        | App no longer calls it.                                                                            |
| `GET /api/v1/customer/wallet`                               | `{ wallet }`                                                               | Local **Verified**.                                                                                |
| Family, dosage, medicines, dosage prescriptions             | unchanged paths                                                            | Local **Verified**.                                                                                |
| `GET /api/search`, `GET /api/products/{id}`                 | `{ drug, fmcg }`; browse also accepts `category`, `page`, `size`           | Production browse **Verified**. Listing loads one page, then more on request.                      |
| Cart lines, pharmacies, payment, delivery, coupon           | `pharmacyIds` and `type` still required                                    | Local cart read **Verified**.                                                                      |
| `PUT /api/v1/customer/cart/prescription`                    | `{ prescriptionUploadId }` returns the cart                                | Production attach **Verified**.                                                                    |
| `POST /api/v1/customer/cart/checkout`                       | requires `Idempotency-Key`; optional `applyWallet`, `deliveryInstructions` | Production COD checkout **Verified**.                                                              |
| Orders list/detail, payment confirm/reopen                  | `{ orders, stats }` and `OrderView`                                        | Local list/detail **Verified**. Cancel stays UI-only.                                              |
| `GET /api/v1/orders/{orderId}/tracking`                     | `TrackView { order, rider }`                                               | Local **Verified**.                                                                                |
| Prescription uploads                                        | unchanged                                                                  | Production list/detail/upload **Verified**. Older file reads 404.                                  |
| Medicine requests list/create/cancel/cart                   | list is summaries; get-by-id gone                                          | `read()` finds the id on the list. Local list **Verified**.                                        |
| Profile, privacy, partner interest                          | delete is `DELETE /profile`                                                | Local profile/privacy **Verified**.                                                                |
| `PUT/DELETE /api/v1/customer/push-token`                    | 200 `ApiResponse`                                                          | `empty` accepts 200.                                                                               |
| Support cases, messages, images, resolve, `/support/stream` | unchanged                                                                  | Local case list **Verified**.                                                                      |

## Rider matrix

| App call                                                          | Live contract                                        | Status                                                                      |
| ----------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------- |
| Auth OTP and refresh                                              | unchanged                                            | Production OTP sign-in and refresh **Verified**.                            |
| `GET/PUT /api/v1/rider/profile`                                   | multipart field names unchanged                      | Local GET **Verified**.                                                     |
| `GET /api/v1/rider/work-rates`                                    | string rupees plus `dailyBonuses`                    | Parser reads strings, numbers, and nulls. Local **Verified**.               |
| `POST /api/v1/rider/presence`                                     | `{ online, verificationStatus }`                     | Production offline **Verified**. Online 409 while the rider is incomplete.  |
| `POST /api/v1/rider/location`                                     | `nextPingSeconds`                                    | Production 403 `Rider is not approved` for this incomplete account.         |
| `PUT/DELETE /api/v1/rider/push-token`                             | 200 wrapper                                          | Rider client already accepted 200.                                          |
| `POST /api/v1/rider/ride-offer/poll`                              | `{ offer }` with `RideView`                          | Production poll **Verified** with `offer: null`.                            |
| approve / deny                                                    | approve returns `OrderView`; deny is 204             | Production 404 while this rider is incomplete and the order is not offered. |
| `GET /api/v1/rider/orders`                                        | raw array of nearby unassigned orders                | Production **Verified** as `[]`.                                            |
| `GET /api/v1/rider/orders/{id}`                                   | `OrderView`; unassigned `ASSIGNING_RIDER` is visible | Production 404 for the placed order while this rider is incomplete.         |
| arrived, on-the-way, arrived-customer, delivery-otp, parcel-photo | unchanged paths                                      | Production 404 for this incomplete rider.                                   |
| `POST .../payment`                                                | `OrderView`                                          | Production 404 for this incomplete rider.                                   |
| `POST .../deliver`                                                | no body                                              | Production 404 for this incomplete rider.                                   |
| `POST .../claim`                                                  | exists                                               | Unused. App still uses ride-offer approve.                                  |
| Wallet / cashout                                                  | exist                                                | Unused.                                                                     |
| Support                                                           | unchanged                                            | Production list/create/message/resolve **Verified**.                        |

## Outstanding

- Older production prescription files return 404 even though list and detail succeed. A new upload file opens.
- Catalog search can add a product that nearby pharmacies do not stock. The cart then stays `NO_STACK`.
- Nearby rows omit licence, hours, delivery fee, and open-all-night. Those chips stay hidden.
- Product pages have no nearby offer comparison or similar products.
- Ride-offer poll omits pharmacy, drop, COD, and coordinates until the order read fills them.
- Doorstep payment no longer returns a QR.
- Deliver does not store who received the parcel.
- Apps still default to port 8080. Point `EXPO_PUBLIC_API_URL` at 8082 for the local CRM server.
- Rider trip actions need an approved rider. Account `7546027568` is still `incomplete`.
- Profile save requires a full name. This customer profile still has `displayName: null`.

## Tests

Customer Jest: 149 suites, 512 tests, 100% coverage. Rider Jest: 73 suites, 239 tests, 100% coverage. Backend unit tests cover the restored cart and catalog routes. Backend `./mvnw verify` passed, including JaCoCo.
