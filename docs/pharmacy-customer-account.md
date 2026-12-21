# Pharmacy customer account

The profile letter on Home opens My account. The name and phone come from the signed-in session. MedMate Money is the wallet balance from `GET /api/v1/customer/wallet`. Offers and coupons opens the offers screen.

Device permissions and consents on Privacy are `GET` and `PUT /api/v1/customer/privacy`. Each permission and consent is a boolean the server stores. Profile details are `GET` and `PUT /api/v1/customer/profile`. The same save updates the account display name. Delete is `DELETE /api/v1/customer/profile`: the profile row is removed and the account is disabled, then the app signs out on this device. A pharmacy partner leaves `POST /api/v1/customer/partner-interest` with the shop name, Bengaluru area, and a mobile number.

My prescriptions, medicine requests, the dosage reminder, family, and saved addresses open the screens that already exist. Use at checkout opens the Cart tab. Refer and earn reads the referral code from the wallet. Privacy, Help, Terms, Privacy Policy, Payments and Refunds, and Partner with us are account screens. Consultation stays on My account until that screen exists. Notifications opens Privacy and uses the same phone status, or the saved privacy flag when the phone cannot report one. Logout is this device only.

Privacy reads `GET /api/v1/customer/privacy` and saves with `PUT /api/v1/customer/privacy`. Device rows also ask the phone for location, camera, and notification. A row shows Allowed when the phone has granted it. When the phone cannot report a status, the row uses the saved privacy setting. Ask me means it is off. Tapping a row asks the phone, then saves that result. Turning an allowed permission off, or one the phone will not ask about again, opens the phone’s settings. Consent switches update on screen immediately and save on the same privacy API. A privacy load that started before that save does not replace the switch. A failed save puts the switch back. Notifications can report a phone status after a dev build that includes that system module. Until then that row uses the saved setting and opens Settings.

## Orders

Checkout places an order through `POST /api/v1/customer/cart/checkout` and opens the OrderPlaced screen (see [pharmacy-customer-cart.md](pharmacy-customer-cart.md)). Account loads `GET /api/v1/customer/orders` and `GET /api/v1/customer/prescription-uploads` for the stats strip under the name (Orders, Delivered, Prescriptions). Delivered is orders with status `DELIVERED`. My orders subtitle uses the same order list (total and in-progress). Tapping Orders opens **My orders**. Home Order again uses the same order list for the newest order and opens Orders from My orders. Tapping an Order again image or name opens that product’s details. Tapping Prescriptions on the strip opens My prescriptions.

`GET /api/v1/customer/orders` returns `{ orders, stats }` where `stats` is `{ orders, active, spentOnDelivered }`. Active excludes `DELIVERED` and `CANCELLED`. `spentOnDelivered` is the sum of `payable` for delivered orders. Each order includes `statusNote` when the pharmacy or system left a note (for example a cancel reason).

My orders shows a forest header with Account back, Help, title, and the API stats; tabs for Active / Delivered / Cancelled / All; month groups; and order cards for every server status (`PRESCRIPTION_PENDING`, `CONFIRMATION_PENDING`, `ASSIGNING_RIDER`, `RIDER_ASSIGNED`, `RIDER_ARRIVED_PHARMACY`, `RIDER_ON_THE_WAY`, `RIDER_ARRIVED_CUSTOMER`, `DELIVERED`, `CANCELLED`). `RIDER_ARRIVED_PHARMACY` means the rider has reached the pharmacy and is still carrying the order. `RIDER_ARRIVED_CUSTOMER` means the rider has reached the customer and is handing the order over. Track opens the order tracking sheet (placed, packing, on the way, delivered, or cancelled). The items card on that sheet opens OrderPlaced, which follows the order’s current status. A product image or name on My orders, OrderPlaced, tracking, or a prescription opens that product’s details. Bill and View order open OrderPlaced. Help opens Help.

Still to add:

- The live-order card on Account, including the sample “Order waiting for a prescription”, reference, and Track.
- On Help, the live-order card and All orders.
- On Privacy, the Orders row under “What your account holds”.

The ABHA health ID row is not part of this account.
