export const requestsNav = 'My medicine requests';
export const requestsTitleLead = 'Medicines we ';
export const requestsTitleAccent = 'source';
export const requestsTitleTail = ' for you';
export const requestsTitle = `${requestsTitleLead}${requestsTitleAccent}${requestsTitleTail}`;
export const requestsEmpty = 'No requests yet';
export const requestAnother = 'Request another medicine';
export const requestSentBody =
  'The MedMate team checks with pharmacies and distributors, usually within 4 hours (8 AM to 11 PM). You’ll see the answer here and in notifications.';
export const waitingToCheck = 'Waiting for the MedMate team to start checking.';
export const arrangedMessage = 'The MedMate team arranged this medicine.';
export const couldNotArrange = 'The MedMate team could not arrange this medicine.';
export const cancelledMessage = 'You cancelled this request.';
export const wantedLabel = 'Wanted';
export const prescriptionMeta = 'Prescription';
export const prescriptionNeeds = 'Needs one';
export const prescriptionNotNeeded = 'Not needed';
export const prescriptionNotSure = 'Not sure';
export const scheduledLabel = 'Scheduled';
export const requestDisclaimer =
  'MedMate does not promise every medicine can be found. Prescription medicines are delivered only against a valid prescription.';
export const requestTitle = 'Request a medicine';
export const requestHeadline = 'Can’t find it nearby?';
export const requestSubtitle =
  'Tell us what you need. The MedMate team tries to source it for you and confirms the price and delivery time before anything is ordered.';
export const requestExampleLead = 'For example: ';
export const requestExample =
  'Travelling and can’t find your usual medicine in a new city? Schedule a request and our team will check and call you back to confirm if it can be arranged.';
export const medicineSection = 'Medicine';
export const medicineName = 'Medicine or brand name';
export const medicinePlaceholder = 'Thyronorm 50';
export const medicineDetails = 'Strength, pack or brand details (optional)';
export const medicineDetailsPlaceholder = 'For example 50 mcg, strip of 10, or…';
export const quantityLabel = 'Quantity';
export const decreaseQuantity = '-';
export const increaseQuantity = '+';
export const prescriptionSection = 'Prescription';
export const prescriptionYes = 'Yes, it needs a prescription';
export const prescriptionNo = 'No, it’s sold without one';
export const prescriptionUnsure = 'I’m not sure';
export const attachLabel = 'Attach one you already sent';
export const attachHint = 'Optional. These are prescriptions already on your account.';
export const attachPrompt = 'Add a prescription';
export const attachPromptBody = 'Upload a new one or pick one you already sent';
export const attachMethodTitle = 'Add or select a prescription?';
export const uploadOwn = 'Upload your own';
export const uploadOwnBody = 'Photo or PDF. You can also send it later.';
export const pickSent = 'Choose one you already sent';
export const attachEmpty = 'You haven’t sent a prescription yet.';
export const attachLoading = 'Loading your prescriptions';
export const attachFailed = 'Prescriptions could not be loaded';
export const attachNone = 'Don’t attach one';
export const attachSignedOut = 'Sign in to choose a prescription you already sent.';
export const uploadInstead = 'Upload a prescription';
export const uploadLater =
  'You can also send it later. The team asks for a valid prescription before delivery.';
export const timingSection = 'When do you need it?';
export const asSoon = 'As soon as it’s arranged';
export const asSoonHint = 'The team tells you the delivery time with the price';
export const scheduleLater = 'Schedule a date and time';
export const scheduleHint = 'Pick when it should arrive';
export const deliverToLabel = 'Deliver to';
export const changeLabel = 'Change';
export const changeAddress = 'Change address';
export const changePhone = 'Change phone';
export const phoneLabel = 'Phone';
export const phonePlaceholder = '10-digit mobile number';
export const noteLabel = 'Anything else? (optional)';
export const notePlaceholder =
  'For example: a substitute with the same salt is fine, or the doctor’s name on the prescription.';
export const requestAssurance =
  'The MedMate team checks with pharmacies and distributors and calls you back to confirm whether it can be arranged, usually within 4 hours (9 AM to 11 PM). Nothing is ordered or charged until you confirm the price.';
export const sendRequest = 'Send request';
export const cancelRequest = 'Cancel request';
export const addToCart = 'Add to cart';
export const requestCartFailed = 'This medicine could not be added';
export const requestsLoading = 'Loading requests';
export const requestsFailed = 'Requests could not be loaded';
export const tryAgain = 'Try again';
export const chooseAddress = 'Choose a delivery address';
export const completedLabel = 'Completed';
export const rejectedLabel = 'Rejected';
export const pendingLabel = 'Request sent';
export const cancelledLabel = 'Cancelled';

export function requestStatus(status: string): string {
  if (status === 'pending') return pendingLabel;
  if (status === 'completed') return completedLabel;
  if (status === 'rejected') return rejectedLabel;
  if (status === 'cancelled') return cancelledLabel;
  return status;
}

export function requestCount(open: number, total: number): string {
  const openLabel = open === 1 ? '1 open' : `${open} open`;
  return `${openLabel} · ${total} in all`;
}

export function requestReference(id: string): string {
  const value = id.startsWith('#') ? id.slice(1) : id;
  const blocks = value.split('-');
  const short =
    blocks.length === 5 && value.length === 36
      ? blocks.map((block) => block.charAt(0)).join('')
      : value;
  return `#${short}`;
}

export function requestSentTitle(id: string): string {
  return `Request ${requestReference(id)} sent`;
}

export function requestWaiting(status: string): string {
  if (status === 'completed') return arrangedMessage;
  if (status === 'rejected') return couldNotArrange;
  if (status === 'cancelled') return cancelledMessage;
  return waitingToCheck;
}

export function prescriptionAnswer(value: string): string {
  if (value === 'required') return prescriptionNeeds;
  if (value === 'not_required') return prescriptionNotNeeded;
  if (value === 'unsure') return prescriptionNotSure;
  return value;
}

export function wantedWhen(timing: string, neededAt: string | null): string {
  if (timing !== 'scheduled') return asSoon;
  if (neededAt === null) return scheduledLabel;
  const date = new Date(neededAt);
  if (Number.isNaN(date.getTime())) return scheduledLabel;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/[\u202f\u00a0]/g, ' ');
}

export function sentPhrase(value: string, now = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < 60_000) return 'sent just now';
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return minutes === 1 ? 'sent 1 minute ago' : `sent ${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? 'sent 1 hour ago' : `sent ${hours} hours ago`;
  return `sent ${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }).format(date)}`;
}

export function latestOpenRequest<T extends { status: string; createdAt: string }>(
  rows: readonly T[],
): T | null {
  let latest: T | null = null;
  for (const row of rows) {
    if (row.status !== 'pending') continue;
    if (latest === null || Date.parse(row.createdAt) > Date.parse(latest.createdAt)) latest = row;
  }
  return latest;
}

export function teamCalls(phone: string): string {
  return `The team calls you at ${phone}.`;
}
