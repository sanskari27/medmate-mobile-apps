# Pharmacy customer cart

The Cart tab is the checkout screen. It loads `GET /api/v1/customer/cart` on focus and keeps the full cart response in local screen state after every mutation.

UI is a sectioned checkout (medicines, address, pharmacy stacks, Rx, delivery speed, offers, bill, payment) with a sticky place-order bar. Quantity changes use the shared `QuantityStepper`. Each cart line shows the catalogue product image when the cart response includes `image` (pill icon fallback when null).

Offers on checkout load coupons for the selected pharmacy stack only (`GET /api/v1/customer/pharmacies/{pharmacyId}/coupons` for each pharmacy in that stack). A coupon from another pharmacy stays off the rail. Choosing a different stack reloads the rail. The rail is a horizontal set of dashed tickets, with the best coupon highlighted. Tap a ticket to apply; tap the applied ticket to remove. View all opens the Offers screen.

## Add from catalogue

`ADD` / Add to cart on Search, Category listing, Product detail (including similar products), Pharmacy shelf, and Home Order again all call `PUT /api/v1/customer/cart/lines` through `savePharmacyLine`. After the first add, the control becomes a `QuantityStepper` so the on-card counter updates with + / −. Qty `0` removes the line (`DELETE`). Each screen keeps a session basket for that visit. Order again Reorder writes every line from the newest order at its ordered qty, then opens the Cart tab.

## Client calls

| Action           | Endpoint                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Add / change qty | `PUT /api/v1/customer/cart/lines` `{productId, qty}`                                                                                    |
| Remove line      | `DELETE /api/v1/customer/cart/lines/{productId}`                                                                                        |
| Choose stack     | `PUT /api/v1/customer/cart/pharmacies` `{pharmacyIds}`                                                                                  |
| Delivery speed   | `PUT /api/v1/customer/cart/delivery-type` `{type}` (`STANDARD` \| `INSTANT`). UI labels: Instant (`INSTANT`) and Scheduled (`STANDARD`) |
| Payment          | `PUT /api/v1/customer/cart/payment-method` `{type}` (`COD` \| `UPI` \| `CARD`). UPI and card show only when Cashfree enables that rail. |
| Coupon           | `PUT` / `DELETE /api/v1/customer/cart/coupon`                                                                                           |
| Attach Rx        | `PUT /api/v1/customer/cart/prescription` `{prescriptionUploadId}` (one upload for the whole cart)                                       |
| Place order      | `POST /api/v1/customer/cart/checkout`. COD → **OrderPlaced**. UPI/card → **Payment** with Cashfree `payment.sessionId`.                 |
| Confirm payment  | `POST /api/v1/customer/orders/{orderId}/payment/confirm` after the Cashfree SDK callback or return URL (server checks Cashfree).        |
| Pay again        | `POST /api/v1/customer/orders/{orderId}/payment` for a fresh session while the order stays payable.                                     |

Prescription is cart-level, not per line. Line `requiresPrescription` only marks which medicines need Rx; the Checkout Rx section attaches one upload for the whole cart. Tapping **Add a prescription** opens a dialog: **Upload your own** (navigates to `UploadPrescription` with `purpose: 'cart'`) or **Use a verified prescription** (lists `approved` uploads, then attaches via the cart prescription endpoint). Cart purpose attaches then returns to the Cart tab. Medicine-request opens upload with `purpose: 'request'` and returns the new upload id to the request form. Library/default purpose keeps the existing PrescriptionDetail flow.

Attaching any prescription clears the Rx step for place order. A freshly uploaded file stays `pending` / `PENDING_VERIFICATION`; the customer can still place the order. The order starts in `PRESCRIPTION_PENDING` until platform staff approve the prescription, then `CONFIRMATION_PENDING` until the pharmacy accepts the order. Choosing an already verified prescription attaches as `VERIFIED`. Missing or rejected Rx still blocks place order (`PRESCRIPTION_REQUIRED`).

Quantity and remove updates apply optimistically and soft-refresh on tab focus so the checkout UI does not flash a full loading state.

Prices and fees always come from the cart `totals` payload. Pharmacy suggestions are **stacks** shown as a horizontal scroll; each card maps to one stack. Each pharmacy name in the card is a dashed square chip, stacked in a column. The card does not join those names with a plus.

## Server fees (already configured)

`medmate.cart.fees` in pharmacy_server `application.yml`:

- handling-fee: 5.00
- platform-fee: 10.00
- tax-total: 0.00
- cod-fee: 0.00
- instant-fee: 25.00

Distance delivery remains ₹0 within 3 km and ₹20 beyond. UPI and card are offered when Cashfree reports those rails as eligible.

## Online payment (Cashfree)

Checkout for UPI or card creates a Cashfree order and returns `payment` with `sessionId`, `orderId`, `environment` (`sandbox` or `production`), and `status`. The Medmate order stays `PAYMENT_PENDING` until payment is confirmed. Cash on delivery still places the order immediately.

The **Payment** screen opens Cashfree web checkout (`react-native-cashfree-pg-sdk` `doWebPayment`) with that session. Cashfree is given an HTTPS return URL (`/payments/cashfree/return`), which redirects to `medmate-pharmacycustomer://payment/return?order_id=…`. `onVerify`, `onError`, and that deep link each call `payment/confirm`. The server checks Cashfree Get Order (same settlement as the signed webhook at `/webhooks/cashfree`) and only then leaves `PAYMENT_PENDING`. A failed or dropped payment sets `payment.status` to `FAILED` and stays payable. The failure screen shows the amount still due, that nothing was charged, and that the order is still open. **Pay again** opens a new session. **My orders** leaves checkout without cancelling the order.

My orders and OrderPlaced send `PAYMENT_PENDING` orders back to **Payment**. Rebuild the native dev client after adding the Cashfree SDK (Expo Go cannot load it).

## Order placed

After a settled checkout, the app opens `OrderPlaced` (not `OrderDetails`). The screen loads `GET /api/v1/customer/orders/{orderId}` and shows a full-bleed success header, overlapping order summary card (order id, item count, pharmacy, thumbs, ETA), a “What happens next” card with icon steps, bill, delivery address, sold-by, MedMate Money reward, help/refund, and notifications. Prescription verification stays on the cart before checkout; this screen does not show an Rx upload CTA or doctor-call step. The timeline includes an Rx info step only when the order has prescription lines. **Track order** is a footer link that opens order tracking (the ETA banner also links there). The sheet follows Placed (`PRESCRIPTION_PENDING`, `CONFIRMATION_PENDING`, `ASSIGNING_RIDER`), Packing (`RIDER_ASSIGNED`, `RIDER_ARRIVED_PHARMACY`), On the way (`RIDER_ON_THE_WAY`, `RIDER_ARRIVED_CUSTOMER`), and Delivered. A cancelled order replaces the stepper. **Cancel order** shows only for `PRESCRIPTION_PENDING` and `CONFIRMATION_PENDING`. The pharmacy row uses the phone, address, and coordinates already on the order. Once a rider is assigned, the order includes `rider` (`phone`, `displayName`). The rider card says where they are heading: the pharmacy name after assignment, then the delivery place once they leave the store without a live ETA. The pharmacist registration number is not stored, so the row shows the drug licence and the pharmacist's name. Copy writes the order number through `expo-clipboard`; a dev client built before that dependency needs a rebuild before Copy works on device.

Settled checkout credits ₹15 MedMate Money via the wallet (`ORDER_CREDITS`) and returns `reward` on the order payload.

## Out of this pass

Doctor consultation and the upsell rail are not built. Order tracking follows the live rider once the order is on the way. My orders on Account lists `GET /api/v1/customer/orders` (with `stats`) and opens Track / OrderPlaced from each card. `OrderDetails` remains a stub.
