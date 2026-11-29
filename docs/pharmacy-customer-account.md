# Pharmacy customer account

The profile letter on Home opens My account. The name and phone come from the signed-in session. MedMate Money is the wallet balance from `GET /api/v1/customer/wallet`. Offers and coupons opens the offers screen.

Device permissions and consents on Privacy are `GET` and `PUT /api/v1/customer/privacy`. Each permission and consent is a boolean the server stores. Profile details are `GET` and `PUT /api/v1/customer/profile`. The same save updates the account display name. Delete is `POST /api/v1/customer/profile/delete`: the profile row is removed and the account is disabled, then the app signs out on this device. A pharmacy partner leaves `POST /api/v1/customer/partner-interest` with the shop name, Bengaluru area, and a mobile number.

My prescriptions, medicine requests, the dosage reminder, family, and saved addresses open the screens that already exist. Use at checkout opens the Cart tab. Refer and earn reads the referral code from the wallet. Privacy, Help, Terms, Privacy Policy, Payments and Refunds, and Partner with us are account screens. Consultation stays on My account until that screen exists. Notifications opens Privacy and uses the same phone status, or the saved privacy flag when the phone cannot report one. Logout is this device only.

Privacy reads `GET /api/v1/customer/privacy` and saves with `PUT /api/v1/customer/privacy`. Device rows also ask the phone for location, camera, and notification. A row shows Allowed when the phone has granted it. When the phone cannot report a status, the row uses the saved privacy setting. Ask me means it is off. Tapping a row asks the phone, then saves that result. Turning an allowed permission off, or one the phone will not ask about again, opens the phone’s settings. Consent switches update on screen immediately and save on the same privacy API. A privacy load that started before that save does not replace the switch. A failed save puts the switch back. Notifications can report a phone status after a dev build that includes that system module. Until then that row uses the saved setting and opens Settings.

## Orders, still to add

Checkout places an order through `POST /api/v1/customer/cart/checkout` and opens the OrderPlaced screen (see [pharmacy-customer-cart.md](pharmacy-customer-cart.md)). My orders on Account still shows the static line “1 order · 1 in progress” and does not list server orders yet. When the list exists, add these from the account design as well:

- The stats strip under the name: order count, delivered count, and prescription count.
- The live-order card, including the sample “Order waiting for a prescription”, reference, and Track.
- On Help, the live-order card and All orders.
- On Privacy, the Orders row under “What your account holds”.

The ABHA health ID row is not part of this account.
