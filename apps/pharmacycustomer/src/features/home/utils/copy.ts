/** `minutes` comes from the nearest open pharmacy, and is null when none is known. */
export function deliveryLine(minutes: number | null): string {
  return minutes === null ? 'Delivery from pharmacies near you' : `Delivery in ${minutes} min`;
}
export const searchLabel = 'Search “Vicks VapoRub”';
export const searchScreenTitle = 'Search';
export const searchFieldLabel = 'Search medicines';
export const searchBack = 'Back';
export const searchClear = 'Clear search';
export const searchIdleTitle = 'Find a medicine';
export const searchIdleBody =
  'Search a brand, a salt, or a symptom. Two letters starts the lookup.';
export const searchFailed = 'Something went wrong';
export const searchLoading = 'Searching';
export const searchUpload = 'Upload prescription';
export const searchRequest = 'Request MedMate to get it';
export const searchSort = 'Sort';
export const searchSortTitle = 'Sort by';
export const searchSortRelevance = 'Relevance';
export const searchSortName = 'Name';
export const searchSortPriceAsc = 'Price: low to high';
export const searchSortPriceDesc = 'Price: high to low';
export const searchSortDiscount = 'Biggest discount';
export const searchAdd = 'ADD';
export const searchFilterOtc = 'No prescription';
export const searchFilterRx = 'Prescription';
export const searchFilterDeal = '15% off and more';
export const searchRxMark = 'Rx';
export const searchCompareNote =
  'Strength and pack size differ, so compare on each product page and ask your pharmacist before switching.';
export const searchRxNote =
  'Some of these need a valid prescription. Upload it at checkout or talk to a registered doctor after you order.';
export const searchResultsLead = 'Showing results for ';
export const searchResultsTail = '. Check the spelling if this is not what you meant.';
export const searchCountTail = ' results · pharmacy picked at checkout';
export const searchFooterLead = 'Can’t find it, or not in stock nearby? ';
export const searchFooterOr = ', or ';
export const searchFooterUpload = 'upload a prescription';
export const searchFooterStop = '.';
export const popularLead = 'Popular';
export const popularAccent = 'searches';
export const noResultsBody =
  'Check the spelling, or try the salt name on the pack. Still can’t find it? Ask MedMate to source it: the team checks with pharmacies and distributors and confirms the price and delivery time first.';

export const searchSuggestions = ['Fever', 'Dolo 650', 'Cold and cough', 'Acidity'] as const;

export const popularSearches = [
  'Fever',
  'Dolo 650',
  'Cold and cough',
  'Acidity',
  'Pain relief',
  'Vitamin',
  'Diabetes',
  'Allergy',
] as const;

export function noResultsTitle(query: string): string {
  return `No results for “${query.trim()}”`;
}

export function allFilterLabel(count: number): string {
  return `All ${count}`;
}

export function searchFilterCount(label: string, count: number): string {
  return `${label} ${count}`;
}

export function rupeeAmount(amount: number): string {
  const fixed = amount.toFixed(2);
  const rupees = fixed.endsWith('.00') ? fixed.slice(0, -3) : fixed;
  return `₹${rupees}`;
}

export function searchAddLabel(name: string): string {
  return `Add ${name}`;
}

export const categoryLoading = 'Loading products';
export const categoryEyebrow = 'Category';
export const categoryHome = 'Home';
export const categoryCheckoutNote = 'Choose the pharmacy at checkout';

/** `minutes` comes from the nearest open pharmacy, and is null when none is known. */
export function categoryNote(minutes: number | null): string {
  if (minutes === null) return categoryCheckoutNote;
  return `${deliveryLine(minutes)} · ${categoryCheckoutNote}`;
}

export const categoryRecommended = 'Recommended';

export const categoryEmpty = 'Nothing in this category yet';
export const categoryDisclaimer =
  'Products for everyday care. For a medicine your doctor prescribed, search by name or upload the prescription.';
export const otherStoresLabel = 'Other health stores';

export function productCount(total: number): string {
  return total === 1 ? '1 product' : `${total} products`;
}

export function categoryCatalogLine(products: number, brands: number): string {
  const brandCount = brands === 1 ? '1 brand' : `${brands} brands`;
  return `${productCount(products)} · ${brandCount}`;
}

export function categoryPrescriptionLine(
  withoutPrescription: number,
  needsPrescription: number,
): string {
  const open =
    withoutPrescription === 1
      ? '1 without prescription'
      : `${withoutPrescription} without prescription`;
  const closed =
    needsPrescription === 1 ? '1 needs a prescription' : `${needsPrescription} need a prescription`;
  return `${open} · ${closed}`;
}

export function offLabel(percent: number): string {
  return `${percent}% OFF`;
}

export function showMoreLabel(total: number, shown: number): string {
  const more = Math.min(20, Math.max(0, total - shown));
  return `Show ${more} more of ${total}`;
}

export function categoryMoreLabel(remaining: number): string {
  return remaining === 1 ? 'Show 1 more' : `Show ${remaining} more`;
}
export const profileLabel = 'Profile';
export const profileMark = 'P';
export const walletLabel = 'Wallet';
export const offersTitle = 'Offers and coupons';
export const offersRailLead = 'Offers';
export const offersRailAccent = '& coupons';
export const offersRailTitle = `${offersRailLead} ${offersRailAccent}`;
export const seeAllOffers = 'See all';
export const offersRailEmpty = 'No coupons nearby';
export const offersRailNote = 'One coupon per order. Prescription medicines are never discounted.';

export const orderAgainLead = 'Order';
export const orderAgainAccent = 'again';
export const orderAgainTitle = `${orderAgainLead} ${orderAgainAccent}`;
export const orderAgainMyOrders = 'My orders';
export const orderAgainReorder = 'Reorder your last order';

export function orderAgainQtyLabel(qty: number): string {
  return qty === 1 ? 'Qty 1' : `Qty ${qty}`;
}

export function orderAgainReorderHint(count: number): string {
  const items = count === 1 ? '1 item' : `${count} items`;
  return `Adds ${items} to your basket`;
}
export const offersSaveLead = 'Save on ';
export const offersSaveAccent = 'health products';
export const offersNeedAddress = 'Choose a delivery address to see coupons nearby';
export const offersNoneLead = 'No coupons at pharmacies near you';
export const offersLoading = 'Loading offers';
export const offersFailed = 'Coupons could not be loaded';
export const offersForYou = 'Coupons for you';
export const offersBest = 'Best for your cart';
export const offersOff = 'OFF';
export const offersPercentNeed = 'Percent off eligible health products in this order';
export const offersFlatNeed = 'Flat amount off eligible health products in this order';
export const offersCodeLabel = 'Coupon code';
export const offersCodePlaceholder = 'Enter code';
export const offersApply = 'Apply';
export const offersEmptyTitle = 'No coupons nearby';
export const offersEmptyBody =
  'Pharmacies near this address are not running a coupon right now. Enter a code above if you have one, and it will be ready at checkout.';
export const offersAddressTitle = 'Coupons follow your address';
export const offersAddressBody =
  'Choose a delivery address to see the coupons those pharmacies accept. You can still enter a code.';
export const offersEmptyCart =
  'Your cart is empty. A coupon you apply now is used when you check out.';
export const offersCartReady = 'A coupon you apply is used when you check out.';
export const offersMoneyTitle = 'MedMate Money';
export const offersMoneyLead = 'Rewards balance · earn ₹15 on every order you place';
export const offersMoneyBody =
  'Use it at checkout for part or all of an order. It goes back to your wallet if you cancel.';
export const offersRefer = 'Refer a friend';
export const offersCheckout = 'Use at checkout';
export const offersHowLead = 'How coupons ';
export const offersHowAccent = 'work';
export const offersRuleOne = 'One coupon per order. Coupons cannot be combined.';
export const offersRuleMoney = 'MedMate Money can be used together with a coupon.';
export const offersRuleRx = 'Coupons and offers never apply to prescription medicines.';
export const offersInviteTitle = 'Invite a friend';
export const offersInviteBody = 'They save ₹100 on health products, you earn ₹100 MedMate Money.';
export const offersBalanceBlank = '—';

export function offersLead(addressed: boolean, count: number): string {
  if (!addressed) return offersNeedAddress;
  if (count === 0) return offersNoneLead;
  const noun = count === 1 ? '1 coupon' : `${count} coupons`;
  return `${noun} · one coupon per order`;
}

export function offersApplyLabel(code: string): string {
  return `${offersApply} ${code}`;
}

export function offersAppliedLabel(code: string): string {
  return `Applied ${code}`;
}

export function offersTermsLabel(code: string): string {
  return `Terms for ${code}`;
}

export function offersFailure(payload: string | undefined): string {
  return payload ?? offersFailed;
}
export const alertsLabel = 'Notifications';
export const offersLabel = 'Offers';
export const sourceEyebrow = "Can't find a medicine?";
export const sourceTitle = "Tell us, we'll try to source it";
export const sourceNote = 'We call back with price and time';
export const sourceAction = 'Request it';

export const homeAll = 'All';
export const homeUpload = 'Upload Rx';

export function categoryChipLabel(category: string): string {
  return `Browse ${category}`;
}

export function emailInitial(email: string | null): string {
  if (email === null) return profileMark;
  const trimmed = email.trim();
  if (trimmed.length === 0) return profileMark;
  return trimmed.charAt(0).toUpperCase();
}

export function rupee(balance: number): string {
  return `₹${balance}`;
}

export function walletAction(balance: number | null): string {
  if (balance === null) return walletLabel;
  return `${walletLabel}, ${rupee(balance)}`;
}

export function placeSummary(label: string, line: string): string {
  const trimmed = line.trim();
  if (trimmed.length === 0) return label;
  return `${label} · ${trimmed}`;
}

export const chooseAddress = 'Choose address';
export const pharmaciesLead = 'Pharmacies';
export const pharmaciesAccent = 'near you';
export const pharmaciesTitle = `${pharmaciesLead} ${pharmaciesAccent}`;
export const seeAllPharmacies = 'See all';
export const fastestLabel = 'Fastest';
export const pharmaciesEmpty = 'No pharmacies nearby';
export const pharmaciesEmptyNote =
  'Licensed stores that deliver to this address will show up here.';
export const notDeliveringTitle = 'Not delivering to this address yet';
export const notDeliveringNote =
  'No partner pharmacy delivers to this address. Try another address.';
export const notDeliveringAction = 'Change address';
export const pausedTitle = 'Pharmacies near you aren’t taking orders right now';
export const pausedNote = 'Please check back later, or try another address.';
export const cartPharmacyClosed = 'The pharmacy is closed right now';
export const pharmaciesNone = 'No matching pharmacies';
export const pharmaciesNoneNote = 'Try another name, area, or filter.';
export const pharmacyFallback = 'Pharmacy';
export const homeLoading = 'Loading home';
export const homeFailed = 'Something went wrong';
export const tryAgain = 'Try again';
export const homeTab = 'Home';
export const pharmacyTab = 'Pharmacy';
export const pharmaciesLoading = 'Finding pharmacies near you';
export const cartBack = 'Back';
export const checkoutTitle = 'Checkout';
export const cartHelp = 'Help';
export const cartAddItems = '+ Add items';
export const cartMedicines = 'Your medicines';
export const cartDeliverTo = 'Deliver to';
export const cartChangeAddress = 'Change';
export const cartReceiver = 'Receiver:';
export const cartChoosePharmacy = 'Choose pharmacy';
export const cartPrescription = 'Prescription';
export const cartDeliverySpeed = 'Delivery speed';
export const cartOffers = 'Offers and coupons';
export const cartViewAllOffers = 'View all';
export const cartOfferBest = 'Best';
export const cartOffersEmpty = 'No coupons nearby';
export const cartOffersNote =
  'One coupon per order. Coupons never apply to prescription medicines.';
export const cartOfferTap = 'tap to apply';
export function cartOfferSaveHint(amount: string): string {
  return `Save ${amount} · ${cartOfferTap}`;
}
export function cartOfferSavedHint(amount: string): string {
  return `Saved ${amount}`;
}
export const cartBill = 'Bill summary';
export const cartPayment = 'Payment';
export const cartPlaceOrder = 'Place order';
export const cartEmptyTitle = 'Your cart is empty';
export const cartEmptyBody = 'Add medicines from a pharmacy nearby, then check out here.';
export const cartBrowse = 'Browse pharmacies';
export const cartLoading = 'Loading cart';
export const cartFailed = 'Cart could not be loaded';
export const cartRxRequired = 'Prescription required';
export const cartRxRejected = 'Prescription was rejected';
export const cartUploadRxPrompt = 'Add a prescription';
export const cartUploadRxPromptBody = 'Upload a new one or pick one on file';
export const cartUploadRx = 'Upload your own';
export const cartUploadRxBody = 'Photo or PDF · a pharmacist checks it after you place the order';
export const cartRxMethodTitle = 'Add or select prescription?';
export const cartSelectRx = 'Use a verified prescription';
export const cartSelectRxBody = 'Choose one already approved on file';
export const cartSelectRxEmpty = 'No verified prescriptions on file yet';
export const cartSelectRxFailed = 'Verified prescriptions could not be loaded';
export const cartRxAttached = 'Verified prescription attached';
export const cartRxPendingBody =
  'Attached · a pharmacist checks it after you place the order · you can place the order now';
export const cartRxRejectedBody = 'Upload a new one or pick a verified prescription on file';
export const cartRxPendingPlaceHint =
  'A pharmacist checks the prescription, then the pharmacy confirms the order';
export const cartRiderNote = 'Add instructions for the rider';
export const cartRiderNoteSet = 'Instructions for the rider';
export const cartNoAddress = 'Choose a delivery address';
export const cartNoStacks = 'No pharmacy nearby can fill every item';
export const cartBestChoice = 'Best choice';
export const cartLowestPrice = 'Lowest price';
export const cartAllInStock = 'All items in stock';
export const cartInstant = 'Instant';
export const cartScheduled = 'Scheduled';
export const cartInstantEta = '12 min';
export const cartScheduledEta = 'Pick a slot';
export const cartSpeedHint =
  'Shares a rider with nearby orders when you schedule. Instant uses a dedicated rider. Times are estimates.';
export const cartClearCoupon = 'Remove';
export const cartToPay = 'To pay';
export const cartSavingsLead = 'You save ';
export const cartSavingsTail = ' on health products';
export const cartBillDetail = 'See detailed bill';
export const cartChargesMean = 'What do these charges mean?';
export const cartChargesBody =
  'Delivery follows distance. Handling and platform fees come from MedMate. Instant fee applies only for Instant delivery. COD fee applies only when you pay cash.';
export const cartSoon = 'Soon';
export const cartPlaceBlocked = 'Finish the steps above to place your order';
export const cartPlacing = 'Placing order';
export const orderDetailsTitle = 'Order';
export const orderDetailsStub = 'Order details will show here.';
export const ordersTitle = 'My orders';
export const ordersEmpty = 'No orders yet';
export const ordersFailed = 'Orders could not be loaded';
export const ordersLoading = 'Loading orders';
export const ordersRetry = 'Try again';
export const orderPlacedBack = 'Back';
export const orderPlacedTitle = 'Order placed';
export const orderPlacedTitlePacking = 'Being packed';
export const orderPlacedTitleWay = 'On the way';
export const orderPlacedTitleDelivered = 'Delivered';
export const orderPlacedTitleCancelled = 'Cancelled';
export const orderPlacedBadge = 'ORDER PLACED';
export const orderPlacedBadgePacking = 'BEING PACKED';
export const orderPlacedBadgeWay = 'ON THE WAY';
export const orderPlacedBadgeDelivered = 'DELIVERED';
export const orderPlacedBadgeCancelled = 'CANCELLED';
export const orderPlacedFailed = 'Order could not be loaded';
export const orderPlacedRetry = 'Try again';
export const paymentTitle = 'Pay for your order';
export const paymentOpening = 'Opening Cashfree…';
export const paymentConfirming = 'Confirming payment…';
export const paymentWaiting = 'Waiting for Cashfree to confirm…';
export const paymentFailedBadge = 'Payment incomplete';
export const paymentFailedTitle = 'Payment did not go through';
export const paymentFailedBody = 'Your order is still open. Pay again when you are ready.';
export const paymentFailedSafeTitle = 'Nothing was charged';
export const paymentFailedSafeBody = 'This payment stopped before any money was taken.';
export const paymentFailedHoldTitle = 'Your order is still open';
export const paymentFailedHoldBody = 'The medicines stay reserved until you pay or cancel.';
export const paymentFailedAmount = 'Amount due';
export const paymentFailedDetail = 'What happened';
export const paymentErrorTitle = 'Payment could not be opened';
export const paymentPayAgain = 'Pay again';
export const paymentMyOrders = 'My orders';
export const paymentMissingSession = 'Payment could not be started. Try again from My orders.';
export const paymentBack = 'Back';
export const orderPlacedTrack = 'Track order';
export const orderPlacedTrackShort = 'Track';
export const orderPlacedHelpCentre = 'Help centre';
export const orderPlacedRefundPolicy = 'Refund policy';
export const orderPlacedCancelTitle = 'Cancellation and help';
export const orderPlacedCancelBody =
  'You can cancel while the pharmacy is still confirming. After that, open Help if something goes wrong.';
export const orderPlacedHelpTitle = 'Need help?';
export const orderPlacedHelpBody =
  'Open Help if something is missing, late, or not what you ordered.';
export const orderPlacedDeliveredHelpTitle = 'Something not right?';
export const orderPlacedDeliveredHelpBody =
  'If a medicine is missing, wrong, or the seal was broken, tell us from Help.';
export const orderPlacedCancelledTitle = 'This order was cancelled';
export const orderPlacedCancelledUnpaid =
  'Nothing was charged. You can place the order again from Home.';
export const orderPlacedCancelledPaid =
  'A refund is on the way. Help can check the status if you need it.';
export const orderPlacedNotifyTitle = 'Get live order updates';
export const orderPlacedNotifyAction = 'Turn on';
export const orderPlacedNextLead = 'What happens';
export const orderPlacedNextAccent = 'next';
export const orderPlacedHappenedLead = 'What';
export const orderPlacedHappenedAccent = 'happened';
export const orderPlacedNextTitle = 'What happens next';
export const orderPlacedNextRx = 'Your prescription is verified';
export const orderPlacedNextRxBody =
  'A pharmacist checks it before the pharmacy confirms your order';
export const orderPlacedNextPacked = 'Packed and checked';
export const orderPlacedNextPackedBody =
  'The pharmacy packs prescription medicines once that is done';
export const orderPlacedNextPackedBodyOtc = 'The pharmacy packs and checks your medicines';
export const orderPlacedNextWay = 'On its way';
export const orderPlacedNextWayBody = 'A rider brings it to your door';
export const orderPlacedDetails = 'Order details';
export const orderPlacedItemTotal = 'Item total';
export const orderPlacedDelivery = 'Delivery';
export const orderPlacedToPay = 'To pay on delivery';
export const orderPlacedPaid = 'Paid';
export const orderPlacedTotal = 'Order total';
export const orderPlacedDeliverTo = 'Deliver to';
export const orderPlacedInstructions = 'Instructions';
export const orderPlacedSoldBy = 'Sold by';
export const orderPlacedPayment = 'Payment';
export const orderPlacedRewardTitle = 'You earned MedMate Money';
export const orderPlacedRewardWallet = 'Wallet balance';
export const orderTrackingTitle = 'Track order';
export const orderTrackingStub = 'Live tracking will show here.';
export const orderTrackingDelivered = 'Delivered.';
export const orderTrackingCancelled = 'This order was cancelled.';
export const orderTrackingExpired = 'Sign in again to keep watching the rider.';
export const orderTrackingBack = 'Back';
export const orderTrackingHelp = 'Help';
export const orderTrackingEyebrowPlaced = 'Order placed';
export const orderTrackingEyebrowRider = 'Finding a rider';
export const orderTrackingEyebrowWay = 'Out for delivery';
export const orderTrackingEyebrowDelivered = 'Delivered';
export const orderTrackingEyebrowCancelled = 'Cancelled';
export const orderTrackingWaitingTitle = 'Waiting to confirm';
export const orderTrackingRxTitle = 'Waiting on a prescription';
export const orderTrackingFindingTitle = 'Finding a rider';
export const orderTrackingConfirmHint = 'Usually within a few minutes during store hours.';
export const orderTrackingRxCard = 'Waiting for a pharmacist to check your prescription';
export const orderTrackingRxHint = 'This usually takes a few minutes during store hours.';
export const orderTrackingFindingHint =
  "You'll see them here once they're on the way to the store.";
export const orderTrackingHeadingStore = 'Rider is heading to the store';
export const orderTrackingCollecting = 'Collecting your order';
export const orderTrackingArrivedTitle = 'Rider has arrived';
export const orderTrackingLateTitle = 'Taking longer than usual';
export const orderTrackingDeliveredTitle = 'Order delivered';
export const orderTrackingCancelledTitle = 'Order cancelled';
export const orderTrackingNothingCharged = 'Nothing was charged.';
export const orderTrackingRefund = 'A refund is on the way.';
export const orderTrackingStagePlaced = 'Placed';
export const orderTrackingStagePacking = 'Finding Rider';
export const orderTrackingStageWay = 'On the way';
export const orderDeliveryPinTitle = 'Delivery PIN';
export const orderDeliveryPinBody = 'Share this code with your rider when they arrive.';
export const orderTrackingStageDelivered = 'Delivered';
export const orderTrackingPartner = 'Your delivery partner';
export const orderTrackingAtPharmacy = 'At the pharmacy';
export const orderTrackingRunningLate = 'Running late';
export const orderTrackingAtDoor = 'At your door';
export const orderTrackingPickup = 'Pickup';
export const orderTrackingStore = 'Store';
export const orderTrackingCopy = 'Copy';
export const orderTrackingCopied = 'Copied';
export const orderTrackingWhen = 'When it arrives';
export const orderTrackingSeal =
  'The pharmacy packs and seals your order. Check the seal is unbroken before you accept it.';
export const orderTrackingMatch =
  'Match the medicines, strength and quantity with your bill, and check the expiry date on each pack.';
export const orderTrackingRefuse =
  "If the seal is broken or something is wrong, don't accept or use it. Tell us.";
export const orderTrackingWrong = 'Something not right?';
export const orderTrackingWrongBody = 'Missing or wrong item, broken seal, late order, payment';
export const orderTrackingCancel = 'Cancel order';
export const orderTrackingCancelTitle = 'Cancel this order?';
export const orderTrackingCancelConfirm = 'Yes, cancel it';
export const orderTrackingKeep = 'Keep order';
export const orderTrackingCancelUnpaid = 'You have not been charged. This cannot be undone.';

export function orderTrackingCancelPaid(platformFee: string | null): string {
  const kept = platformFee === null ? '' : ` The ${platformFee} platform fee is not refunded.`;
  return `We will refund your online payment.${kept} This cannot be undone.`;
}

export const orderTrackingHome = 'Back to home';
export const orderTrackingNeedHelp = 'Need help?';
export const orderTrackingGetHelp = 'Get help';
export const orderTrackingCallRider = 'Call rider';
export const orderTrackingReorder = 'Reorder';
export const orderTrackingFootnote =
  'Status updates come from the pharmacy as it confirms, packs and hands over to a rider. You can cancel until the pharmacy accepts the order.';
export const orderTrackingLatePanel =
  "This is past the store's estimate. We can check with the pharmacy and rider for you.";
export const orderTrackingMinute = 'min';
export const orderTrackingRetry = 'Try again';

export function orderTrackingDistance(meters: number | null): string | null {
  if (meters == null || meters < 0) return null;
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

export function orderTrackingEta(seconds: number | null): string | null {
  if (seconds == null || seconds < 0) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes === 1 ? 'About 1 min away' : `About ${minutes} min away`;
}

export function orderTrackingLive(orderId: string): string {
  return `Live · ${orderId}`;
}

export function orderTrackingDonePill(orderId: string): string {
  return `Delivered · ${orderId}`;
}

export function orderTrackingCancelledPill(orderId: string): string {
  return `Cancelled · ${orderId}`;
}

export function orderTrackingConfirmBody(pharmacy: string): string {
  return `Order placed · waiting for ${pharmacy} to confirm. Usually a few minutes during store hours.`;
}

export function orderTrackingRxBody(pharmacy: string): string {
  return `A pharmacist checks your prescription before ${pharmacy} confirms the order.`;
}

export function orderTrackingFindingBody(pharmacy: string): string {
  return `${pharmacy} accepted your order. We're assigning a rider.`;
}

export function orderTrackingConfirmCard(pharmacy: string): string {
  return `Waiting for ${pharmacy} to confirm`;
}

export function orderTrackingFindingCard(pharmacy: string): string {
  return `Looking for a rider near ${pharmacy}`;
}

export function orderTrackingEstimate(kind: string, low: number, high: number): string {
  return `${kind} · store estimate ${low}–${high} min`;
}

export function orderTrackingHeadingStoreBody(pharmacy: string): string {
  return `Your rider is on the way to ${pharmacy}.`;
}

export function orderTrackingHeadingTo(destination: string): string {
  return `Heading to ${destination}`;
}

export function orderTrackingCollectingBody(pharmacy: string): string {
  return `Your rider has reached ${pharmacy}.`;
}

export function orderTrackingArriving(minutes: number): string {
  return `Arriving in ${minutes} min`;
}

export function orderTrackingArrivingBody(place: string): string {
  return `Your rider is on the way to ${place}`;
}

export function orderTrackingArrivedBody(place: string): string {
  return `Your rider is at ${place}.`;
}

export function orderTrackingLateBody(low: number | null, high: number): string {
  const range = low == null ? `${high} min` : `${low}–${high} min`;
  return `Past the store estimate of ${range}. Sorry for the wait. We can check with the pharmacy and rider for you.`;
}

export function orderTrackingDeliveredBody(clock: string): string {
  return clock ? `Delivered ${clock}.` : 'Delivered.';
}

export function orderTrackingCancelledBody(clock: string, charge: string): string {
  return clock ? `Cancelled ${clock}. ${charge}` : charge;
}

export function orderTrackingMinAway(minutes: number): string {
  return `About ${minutes} min away`;
}

export function orderTrackingLicence(licence: string): string {
  return `Drug licence ${licence}`;
}

export function orderTrackingPharmacist(name: string): string {
  return `Registered pharmacist ${name}`;
}

export function orderTrackingDeliverTo(label: string): string {
  return `Deliver to · ${label}`;
}

export function orderTrackingReceiver(name: string, phone: string): string {
  return `${name} · ${phone}`;
}

export function orderTrackingPlacedAt(clock: string): string {
  return clock ? `Order number · placed ${clock}` : 'Order number';
}

export function orderTrackingItems(count: number, amount: string): string {
  const unit = count === 1 ? 'item' : 'items';
  return `${count} ${unit} · ${amount}`;
}

export function orderTrackingPayLine(payment: string, delivery: string): string {
  return `${payment} · ${delivery}`;
}

export function orderTrackingCallPharmacy(name: string): string {
  return `Call ${name}`;
}
export function orderPlacedStatusLabel(status: string): string {
  switch (status) {
    case 'PAYMENT_PENDING':
      return 'Payment pending';
    case 'PRESCRIPTION_PENDING':
      return 'Prescription pending';
    case 'CONFIRMATION_PENDING':
      return 'Confirmation pending';
    case 'ASSIGNING_RIDER':
      return 'Finding a rider';
    case 'RIDER_ASSIGNED':
      return 'Rider assigned';
    case 'RIDER_ARRIVED_PHARMACY':
      return 'At the pharmacy';
    case 'RIDER_ON_THE_WAY':
      return 'On the way';
    case 'RIDER_ARRIVED_CUSTOMER':
      return 'At your door';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return status;
  }
}

export const ordersAccountBack = 'Account';
export const ordersHelp = 'Help';
export const ordersStatOrders = 'Orders';
export const ordersStatActive = 'Active';
export const ordersStatSpent = 'Spent on delivered';
export const ordersTabActive = 'Active';
export const ordersTabDelivered = 'Delivered';
export const ordersTabCancelled = 'Cancelled';
export const ordersTabAll = 'All';
export const ordersTrack = 'Track';
export const ordersTrackOrder = 'Track Order';
export const ordersViewOrder = 'View order';
export const ordersBill = 'Bill';
export const ordersRxNeeded = 'Rx needed';
export const ordersTrust =
  'Every order is packed by a licensed pharmacy and checked by its registered pharmacist. Orders can be cancelled at no charge until packing starts.';
export const ordersEmptyActive = 'No active orders';
export const ordersEmptyDelivered = 'No delivered orders';
export const ordersEmptyCancelled = 'No cancelled orders';

export function ordersTabLabel(tab: string, count: number): string {
  return `${tab} ${count}`;
}

export function ordersSpentLabel(amount: string): string {
  const value = Number(amount);
  const shown = Number.isFinite(value) ? String(Math.round(value)) : amount;
  return `₹${shown}`;
}

export function orderStatusDetail(
  status: string,
  _needsRx: boolean,
  statusNote: string | null,
): string {
  if (status === 'CANCELLED') {
    return statusNote?.trim() || 'This order was cancelled';
  }
  switch (status) {
    case 'PRESCRIPTION_PENDING':
      return 'Upload a prescription or wait for doctor verification';
    case 'CONFIRMATION_PENDING':
      return 'The pharmacy is confirming your order';
    case 'ASSIGNING_RIDER':
      return 'Pharmacy accepted — assigning a rider';
    case 'RIDER_ASSIGNED':
      return 'Your rider is heading to the pharmacy';
    case 'RIDER_ARRIVED_PHARMACY':
      return 'Your rider has reached the pharmacy';
    case 'RIDER_ON_THE_WAY':
      return 'Rider is bringing your order';
    case 'RIDER_ARRIVED_CUSTOMER':
      return 'Your rider has arrived';
    case 'DELIVERED':
      return 'Order delivered';
    default:
      return '';
  }
}
export function orderPlacedPaymentLine(method: string, placedAt: string): string {
  if (method === 'COD') {
    return `Cash on Delivery · Pay when it arrives · Placed ${placedAt}`;
  }
  return `${method} · placed ${placedAt}`;
}
export function orderPlacedDeliveredLine(when: string): string {
  return `Delivered ${when}`;
}
export function orderPlacedEtaBanner(low: number, high: number): string {
  return `Arriving in ${low}–${high} min`;
}
export function orderPlacedEtaSub(deliveryType: string): string {
  if (deliveryType === 'INSTANT') return 'Instant delivery';
  if (deliveryType === 'STANDARD') return 'Standard delivery';
  return `${deliveryType} delivery`;
}
export function orderPlacedItemsLine(count: number, pharmacyName: string): string {
  const unit = count === 1 ? 'item' : 'items';
  return `${count} ${unit} · ${pharmacyName}`;
}
export function orderPlacedSplit(count: number): string {
  return `Paid once · ${count} pharmacy orders`;
}
export function orderPlacedPharmacyOrder(name: string): string {
  return `${name} order`;
}
export function ordersPaidOnce(count: number): string {
  return `One payment · ${count} pharmacies`;
}
export function orderPlacedKeepReady(amount: string): string {
  return `Keep ${amount} ready for the rider.`;
}
export function orderPlacedRewardEarned(amount: number): string {
  return `You earned ₹${amount} MedMate Money`;
}
export function orderPlacedWalletBalance(amount: number): string {
  return `Wallet balance: ₹${amount}`;
}
export function orderPlacedQty(qty: number): string {
  return `Qty ${qty}`;
}
export function orderPlacedShortId(orderId: string): string {
  const compact = orderId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `#${compact}`;
}
export function orderPlacedLicenceLine(licence: string | null, pharmacist: string | null): string {
  const parts: string[] = [];
  if (licence) parts.push(`Drug Licence ${licence}`);
  if (pharmacist) parts.push(`Pharmacist ${pharmacist}`);
  return parts.join(' · ');
}
export const cartStepCart = 'Cart';
export const cartStepPharmacy = 'Pharmacy';
export const cartStepRx = 'Rx';
export const cartStepPay = 'Pay';
export const cartMedicinesLabel = 'Medicines';
export const cartDeliveryLabel = 'Delivery';
export const cartDiscountLabel = 'Discount';
export const cartHandlingLabel = 'Handling charge';
export const cartPlatformLabel = 'Platform fee';
export const cartTaxLabel = 'Tax';
export const cartCodFeeLabel = 'COD fee';
export const cartInstantFeeLabel = 'Instant fee';
export const cartCashOnDelivery = 'Cash on delivery';
export const cartUpi = 'UPI';
export const cartCard = 'Card';
export const cartNoDeliveryFee = 'No delivery fee';
export const cartFree = 'Free';
export const chatTitle = 'Chat';
export const chatSignIn = 'Sign in to chat with support';
export const chatLoading = 'Loading chats';
export const chatFailed = 'Chats could not be loaded';
export const chatEmpty = 'No issues yet';
export const chatEmptyBody =
  'Start a chat or raise an issue. A support person is assigned to each one.';
export const chatStart = 'Start chat';
export const chatRaise = 'Raise an issue';
export const chatCancel = 'Cancel';
export const chatSubject = 'Subject';
export const chatSubjectPlaceholder = 'What do you need help with?';
export const chatDetails = 'Details';
export const chatDetailsPlaceholder = 'Tell us what happened';
export const chatOpen = 'Open chat';
export const chatSubmit = 'Submit issue';
export const chatSend = 'Send';
export const chatMessagePlaceholder = 'Write a message';
export const chatAttach = 'Attach a photo';
export const chatCamera = 'Take a photo';
export const chatPhoto = 'Photo';
export const chatRemovePhoto = 'Remove photo';
export const chatPhotoDenied = 'Photo access is off';
export const chatMarkResolved = 'Mark resolved';
export const chatResolved = 'This issue is resolved';
export const chatBack = 'Back';

export function cartItemsAt(count: number, pharmacy: string | null): string {
  const items = count === 1 ? '1 item' : `${count} items`;
  if (!pharmacy) return items;
  return `${items} · ${pharmacy}`;
}

export function cartRxNeed(count: number): string {
  return count === 1
    ? 'You need a prescription for 1 medicine in your cart'
    : `You need a prescription for ${count} medicines in your cart`;
}

export function cartUnfulfillable(names: string[]): string {
  if (names.length === 0) return cartNoStacks;
  if (names.length === 1) return `${names[0]} is not available nearby`;
  return `${names.length} items are not available nearby`;
}

export function cartRxAttachmentBody(statuses: string[]): string {
  if (statuses.includes('REJECTED')) return cartRxRejectedBody;
  if (statuses.includes('PENDING_VERIFICATION')) return cartRxPendingBody;
  if (statuses.includes('VERIFIED')) return cartRxAttached;
  return cartUploadRxPromptBody;
}

export function cartBlockerHint(blockers: string[], rxStatuses: string[] = []): string {
  if (blockers.includes('EMPTY_CART')) return cartEmptyTitle;
  if (blockers.includes('SELECT_ADDRESS')) return cartNoAddress;
  if (blockers.includes('NO_STACK')) return cartNoStacks;
  if (blockers.includes('PRESCRIPTION_REQUIRED')) {
    if (rxStatuses.includes('REJECTED')) return cartRxRejected;
    return cartRxRequired;
  }
  if (blockers.includes('SELECT_DELIVERY_TYPE')) return 'Choose a delivery speed';
  if (blockers.includes('SELECT_PAYMENT_METHOD')) return 'Choose a payment method';
  return cartPlaceBlocked;
}

export function cartPaymentLabel(type: string | null): string {
  if (type === 'COD') return 'CASH';
  if (type === 'UPI') return 'UPI';
  if (type === 'CARD') return 'CARD';
  return '—';
}

export function cartToPayLine(type: string | null): string {
  return type === null ? 'TO PAY' : `TO PAY · ${cartPaymentLabel(type)}`;
}

export function distanceLabel(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} km`;
}

/** 15 minutes for the first kilometre, then 5 minutes for each further kilometre. */
export function deliveryMinutes(distanceKm: number): number {
  const kilometres = Math.max(1, Math.ceil(distanceKm));
  return 15 + (kilometres - 1) * 5;
}

export function deliveryTimeLabel(distanceKm: number): string {
  return `● ${deliveryMinutes(distanceKm)} min`;
}

export function arrivalLabel(distanceKm: number): string {
  return `${deliveryMinutes(distanceKm)} min`;
}

export const noDeliveryFee = 'No delivery fee';
export const closedLabel = 'Closed';
export const closesSoonLabel = 'Closes soon';
export const nearestToYou = 'Nearest to you';
export const openAllNight = 'Open all night';
export const allHoursTitle = '24×7 pharmacy';
export const visitStore = 'Visit store';
export const allHoursTag = '24×7';
export const pharmacySearchLabel = 'Search pharmacy, area or speciality';
export const under20Label = 'Under 20 min';
export const within1Label = 'Within 1 km';
export const howDeliveryTitle = 'How delivery works';
export const howDeliveryTime =
  'Times shown are Standard delivery. Express, on a dedicated rider, is offered at checkout.';
export const howDeliveryFee = 'Delivery is free within 3 km. Stores beyond 3 km add ₹20.';
export const howDeliveryPartner =
  'Every partner is a licensed pharmacy with a registered pharmacist.';

export function openNowLabel(count: number): string {
  return `Open now ${count}`;
}

export function deliveringCount(count: number): string {
  return `${count} pharmacies delivering to you`;
}

export function deliveryFeeLabel(amount: string): string {
  if (amount === '0.00') return noDeliveryFee;
  const rupees = amount.endsWith('.00') ? amount.slice(0, -3) : amount;
  return `₹${rupees} delivery`;
}

export function clockLabel(hhmm: string): string {
  const hour = Number(hhmm.slice(0, 2));
  const minute = hhmm.slice(3, 5);
  const suffix = hour >= 12 ? 'pm' : 'am';
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  if (minute === '00') return `${twelve} ${suffix}`;
  return `${twelve}:${minute} ${suffix}`;
}

function kolkataDay(time: number): string {
  return new Date(time + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** `opensAt` is the server's Asia/Kolkata timestamp, such as 2026-12-24T09:00:00+05:30. */
export function opensLabel(opensAt: string, now: Date): string {
  const day = opensAt.slice(0, 10);
  const time = clockLabel(opensAt.slice(11, 16));
  if (day === kolkataDay(now.getTime())) return `Opens at ${time}`;
  if (day === kolkataDay(now.getTime() + 24 * 60 * 60 * 1000)) return `Opens tomorrow at ${time}`;
  const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );
  return `Opens ${weekday} at ${time}`;
}

export function hoursLabel(
  closed: boolean,
  closesOn: string | null,
  opensAt: string | null = null,
  now: Date = new Date(),
): string {
  if (closed && opensAt !== null) return `${closedLabel} · ${opensLabel(opensAt, now)}`;
  if (closed || closesOn === null) return closedLabel;
  return `Open till ${clockLabel(closesOn)}`;
}

/** Why no nearby pharmacy can take the cart now, or null when that is not what blocks it. */
export function cartUnavailable(
  blockers: string[],
  opensAt: string | null,
  now: Date,
): string | null {
  if (blockers.includes('NOT_SERVICEABLE')) return notDeliveringTitle;
  if (blockers.includes('PHARMACIES_PAUSED')) return pausedTitle;
  if (!blockers.includes('PHARMACY_CLOSED')) return null;
  if (opensAt === null) return cartPharmacyClosed;
  return `${cartPharmacyClosed}. ${opensLabel(opensAt, now)}`;
}

export function licenceLine(licence: string | null, pharmacist: string | null): string | null {
  const licenceText = licence?.trim() ?? '';
  const pharmacistText = pharmacist?.trim() ?? '';
  const parts: string[] = [];
  if (licenceText.length > 0) parts.push(`Lic. ${licenceText}`);
  if (pharmacistText.length > 0) parts.push(`Pharmacist ${pharmacistText}`);
  if (parts.length === 0) return null;
  return parts.join(' · ');
}

export function namedPlace(name: string, place: string): string {
  if (place.length === 0) return name;
  return `${name} · ${place}`;
}

export const storeBack = 'Pharmacies';
export const storeHelp = 'Help';
export const storeCategories = 'Categories';
export const storeAllItems = 'All items';
export const storeOpen = 'Open';
export const storeStandard = 'Standard delivery time · Express is offered at checkout';
export const storePrescription =
  'Prescription medicines are dispensed only against a valid prescription checked by the registered pharmacist named above.';
export const storeEmpty = 'This store has nothing in that filter';
export const storeMissing = 'This pharmacy is not nearby';
export const storeDrugLicence = 'Drug licence';
export const storePharmacist = 'Pharmacist';
export const storeAddressLabel = 'Address';
export const storeHours = 'Hours';
export const storeDelivery = 'Delivery';
export const shelfPauseMs = 300;
export const storeLoading = 'Loading this pharmacy';

export function storeSearchLabel(name: string): string {
  return `Search in ${name}`;
}

export function storeCouponApply(code: string): string {
  return `Use ${code} · tap to apply`;
}

export function storeShowAll(total: number, category: string): string {
  return `Show all ${total} in ${category}`;
}

export function openStoreLabel(eyebrow: string, title: string): string {
  return `${eyebrow}, ${title}`;
}

export function storePlace(place: string, distance: string): string {
  if (place.length === 0) return `${distance} away`;
  return `${place} · ${distance} away`;
}

export function storeAddressLine(place: string, city: string, distance: string): string {
  const parts = [place, city].filter((part) => part.length > 0);
  const away = `${distance} from you`;
  if (parts.length === 0) return away;
  return `${parts.join(', ')} · ${away}`;
}

export const cartBarView = 'View cart';

export function cartBarItems(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}

export function cartBarLabel(items: string, total: string | null): string {
  return total === null ? `${cartBarView}, ${items}` : `${cartBarView}, ${items}, ${total}`;
}

export function storesDelivering(count: number, fastestMinutes: number | null): string {
  const stores = `${count} licensed stores delivering now`;
  if (fastestMinutes === null) return stores;
  return `${stores} · fastest in ${fastestMinutes} min`;
}
