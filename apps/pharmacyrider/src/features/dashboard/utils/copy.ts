export const homeTab = 'Home';

export const ordersTab = 'Orders';

export const earningTab = 'Earning';

export const accountTab = 'Account';

export const riderTabCount = 4;

export const locationPending = 'Finding your location';

export const locationUnavailable = 'Location unavailable';

export const notificationsLabel = 'Notifications';

export const sosLabel = 'SOS';

export const sosUnavailable = 'Add an emergency number in your profile before using SOS';

export const onlineTitle = 'Online · finding orders';

export const findingOrdersMeta = 'Finding orders near you';

export function onlineFor(elapsedMs: number): string {
  const minutesTotal = Math.max(0, Math.floor(elapsedMs / 60_000));
  const hours = Math.floor(minutesTotal / 60);
  const minutes = minutesTotal % 60;
  if (hours === 0) return `Online for ${minutes}m`;
  return `Online for ${hours}h ${minutes}m`;
}

export const goOfflineLabel = 'Go offline';

export const rideInProgressAlert = 'Your ride is in progress';

export const offlineTitle = 'You are offline';

export const offlineMeta = 'Go online to get orders near you';

export const goOnlineLabel = 'Go online';

export const searchingTitle = 'Looking for orders near you';

export const activeOrderTitle = 'Active order';

export const activeOrderAssigned = 'Heading to the pharmacy';

export const activeOrderArrived = 'At the pharmacy';

export const activeOrderOnTheWay = 'On the way';

export const activeOrderAtCustomer = 'At the customer';

export const activeOrderPharmacy = 'Pharmacy';

export function activeOrderStatus(
  status:
    'RIDER_ASSIGNED' | 'RIDER_ARRIVED_PHARMACY' | 'RIDER_ON_THE_WAY' | 'RIDER_ARRIVED_CUSTOMER',
): string {
  if (status === 'RIDER_ASSIGNED') return activeOrderAssigned;
  if (status === 'RIDER_ARRIVED_PHARMACY') return activeOrderArrived;
  if (status === 'RIDER_ARRIVED_CUSTOMER') return activeOrderAtCustomer;
  return activeOrderOnTheWay;
}

export const orderTrackingBack = 'Back';

export const orderTrackingHelp = 'Help';

export const helpBack = 'Back';

export const helpTitle = 'Help and support';

export const helpHeadlineLead = 'How can we ';

export const helpHeadlineAccent = 'help you?';

export const helpSearch = 'Search, for example seal or payout';

export const browseLead = 'Browse by ';

export const browseAccent = 'topic';

export const faqLead = 'Frequently ';

export const faqAccent = 'asked';

export const stillNeedHelp = 'Still need help?';

export const stillNeedHelpBody =
  'Contact support opens your issues. A support person is assigned to each one.';

export const helpEmergencyNote =
  'SOS calls the emergency number you saved when you joined. In a medical emergency, call 112 or go to the nearest hospital.';

export const contactSupport = 'Contact support';

export const tryAgain = 'Try again';

export const issuesTitle = 'Issues';

export const issuesBody =
  'You have no issues yet. Start a chat or raise one, and a support person is assigned to it.';

export const issuesSignIn = 'Sign in to see your issues.';

export const issuesLoading = 'Loading issues';

export const issuesFailed = 'Issues could not be loaded';

export const issuesStart = 'Start chat';

export const issuesRaise = 'Raise an issue';

export const issuesCancel = 'Cancel';

export const issuesSubject = 'Subject';

export const issuesSubjectPlaceholder = 'What do you need help with?';

export const issuesDetails = 'Details';

export const issuesDetailsPlaceholder = 'Tell us what happened';

export const issuesOpen = 'Open chat';

export const issuesSubmit = 'Submit issue';

export const issuesSend = 'Send';

export const issuesAttach = 'Attach a photo';

export const issuesCamera = 'Take a photo';

export const issuesPhoto = 'Photo';

export const issuesRemovePhoto = 'Remove photo';

export const issuesPhotoDenied = 'Photo access is off';

export const issuesMessagePlaceholder = 'Write a message';

export const issuesMarkResolved = 'Mark resolved';

export const issuesResolved = 'This issue is resolved';

export const orderTrackingCall = 'Call store';

export const orderTrackingCallCustomer = 'Call';

export const orderTrackingNavigate = 'Navigate';

export const orderTrackingArrived = 'Arrived at pharmacy';

export const orderTrackingArrivedCustomer = 'Arrived at customer';

export const orderTrackingCustomer = 'Customer';

export const orderTrackingCustomerNote = 'Customer note';

export function orderTrackingLandmark(landmark: string): string {
  return `Landmark: ${landmark}`;
}

export const orderTrackingChecks = 'Pickup checks';

export function orderTrackingChecksProgress(done: number, total: number): string {
  return `${done} of ${total} done`;
}

export const orderTrackingSeal = 'Seal is intact';

export const orderTrackingSealHint = "Broken seal? Don't take it — tap Problem";

export const orderTrackingPhoto = 'Photo of sealed parcel';

export const orderTrackingPhotoHint = 'Seal and label visible';

export const orderTrackingPhotoAction = 'Photo';

export const orderTrackingRxCarry =
  'Prescription order. The pharmacist has checked the prescription; you never see or carry it.';

export const orderTrackingProblem = 'Problem? Tap here';

export const orderTrackingPicked = 'Order picked';

export const orderTrackingHandover = 'Hand-over checks';

export const orderTrackingPaidChip = 'PAID ONLINE';

export function orderTrackingPaid(amount: string): string {
  return `Customer paid ${amount} online`;
}

export const orderTrackingPaidHint = 'Do not collect cash.';

export const orderTrackingOtp = 'Delivery OTP';

export const orderTrackingOtpHint = 'Ask the customer for the 4-digit code.';

export const orderTrackingOtpMissing = "Customer can't find the OTP →";

export const orderTrackingOtpWrong = 'That code does not match. Ask the customer again.';

export const orderTrackingReceiver = 'Who is receiving?';

export const orderTrackingReceiverFamily = 'Family';

export const orderTrackingReceiverName = 'Their name';

export const orderTrackingReceiverNamePlaceholder = 'Full name';

export function orderTrackingReceiverHint(name: string, prescription: boolean): string {
  if (prescription) {
    return `Prescription medicines go only to ${name} or an adult family member. Never to security or neighbours.`;
  }
  return `Hand the parcel to ${name} or an adult family member.`;
}

export const orderTrackingPhotoId = 'Check photo ID';

export const orderTrackingPhotoIdHint =
  "This order has a Schedule H1 medicine. Look at the receiver's government photo ID. Don't photograph it.";

export const orderTrackingIdAadhaar = 'Aadhaar';

export const orderTrackingIdLicence = 'Licence';

export const orderTrackingIdVoter = 'Voter ID';

export const orderTrackingIdDigits = 'Last 4 digits on the ID';

export const orderTrackingIdPlaceholder = '1234';

export function orderTrackingIdMatch(name: string): string {
  return `Name and photo match ${name}.`;
}

export const orderTrackingHandoverPhoto = 'Photo of the handover';

export const orderTrackingHandoverPhotoHint =
  'The sealed parcel in their hand, at the door. No faces.';

export const orderTrackingTake = 'Take';

export const orderTrackingCustomerProblem = 'Customer not reachable or another problem';

export const orderTrackingDelivered = 'Delivered';

export const handoverCheckOtp = 'OTP';

export const handoverCheckPayment = 'Payment';

export const orderTrackingPayment = 'Collect with UPI';

export const orderTrackingPaymentHint = 'Ask the customer to scan this QR and pay.';

export const orderTrackingPaymentQr = 'UPI QR';

export const orderTrackingPaymentSuccess = 'Payment successful';

export const orderTrackingPaymentSuccessHint = 'You can finish the hand-over.';

export const handoverCheckReceiver = 'Receiver';

export const handoverCheckPhotoId = 'Photo ID';

export const handoverCheckPhoto = 'Photo';

export const orderTrackingCameraDenied = 'Allow the camera to photograph the sealed parcel.';

export const orderTrackingPharmacist = 'Order is for the pharmacist';

export const orderTrackingPacked = 'Packed, waiting for you';

export const orderTrackingRx = 'RX · PATIENT OR FAMILY ONLY';

export const orderTrackingLoading = 'Loading this order';

export const orderTrackingMissing = 'This order could not be opened';

export function homeGreeting(name: string | null): string {
  const first = name?.trim().split(/\s+/).filter(Boolean)[0];
  if (!first) return 'Hi';
  return `Hi, ${first}`;
}

export function riderInitials(name: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const first = parts[0];
  if (!first) return 'R';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1];
  return `${first[0]}${last[0]}`.toUpperCase();
}

export const ordersIntro = 'Deliveries a pharmacy assigns to you.';

export const emptyOrdersTitle = 'No orders yet';

export const emptyOrdersBody = 'Stay nearby. The next delivery will land on this screen.';

export const newDeliveryReady = 'A new delivery is ready to claim.';

export const rideOfferNewOrder = 'NEW ORDER';

export const rideOfferEarnLabel = 'You earn (estimate)';

export const rideOfferAccept = 'Accept';

export const rideOfferDecline = 'Decline';

export const rideOfferPacked = 'Packed and waiting';

export const rideOfferPrescription = 'RX · PATIENT OR FAMILY';

export const rideOfferPaid = 'Order paid';

export const rideOfferCod = 'COD';

export const rideOfferAddressLater = 'Full address shown after pickup';

export const rideOfferDeclineNote =
  'Declining is fine. It never changes your pay per order; it only counts toward slot bonuses. A missed ring is not a decline.';

export const offerOverlayTitle = 'Show new orders over other apps';

export const offerOverlayBody =
  'Allow MedMate to appear on top so a new order opens on the screen while you are online, even when you are in another app.';

export const offerOverlayAllow = 'Allow';

export const offerOverlayNotNow = 'Not now';

export function rideOfferSecondsLeft(expiresAt: string, nowMs: number): number {
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, Math.ceil((end - nowMs) / 1000));
}

export function rideOfferSecondsLabel(seconds: number): string {
  return seconds === 1 ? '1 second left' : `${seconds} seconds left`;
}

export function rideOfferEarn(rupees: number): string {
  return `₹${rupees}`;
}

export function rideOfferTrip(meters: number): string {
  return `${formatMeters(meters)} trip`;
}

export function rideOfferApproach(meters: number, seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${formatMeters(meters)} · ~${minutes} min`;
}

export function rideOfferDrop(area: string): string {
  return `Drop · ${area}`;
}

function formatMeters(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

export function offerDistance(meters: number, seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${formatMeters(meters)}, ${minutes} min`;
}

export const earningIntro = 'Pay from completed deliveries.';

export const emptyEarningTitle = 'No earnings yet';

export const emptyEarningBody = 'Completed deliveries show the amount you earned.';

export const accountIntro = 'Documents and payout details stay on this profile.';

export const accountFallback = 'Rider profile';

export function accountName(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return accountFallback;
  return trimmed;
}
