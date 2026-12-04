export const aboutTitle = 'Tell us who you are';

export const identityTitle = 'Prove it is you';

export const bankTitle = 'Where we send your pay';

export const stepCount = 3;

export const stepNames = ['You', 'ID', 'Pay'] as const;

export const aboutBody =
  'Payouts and SOS calls use this name and phone. Staff match them with your Aadhaar.';

export const aboutNeeds = [
  'Full name, exactly as printed on Aadhaar',
  'Email for receipts and account updates',
  'Date of birth. You must be 18 or older.',
  'A phone we call only if you press SOS or have an accident',
] as const;

export const identityNeeds = [
  '12-digit Aadhaar number and a photo of the card',
  'PAN and a photo of the card, for tax on payouts',
  'Driving licence, vehicle RC, and insurance',
  '2 to 5 photos of you, each one geotagged',
  'Consent for a police check before you can take orders',
] as const;

export const bankNeeds = [
  'A bank account in your name, or a UPI ID',
  'Tick the box once these payout details are yours and correct',
] as const;

export const needsTitle = 'What we need on this step';

export function stepBody(step: 0 | 1 | 2): string {
  if (step === 0) return aboutBody;
  if (step === 1) return identityIntro;
  return bankIntro;
}

export function stepNeeds(step: 0 | 1 | 2): readonly string[] {
  if (step === 0) return aboutNeeds;
  if (step === 1) return identityNeeds;
  return bankNeeds;
}

export function stepCaption(step: 0 | 1 | 2): string {
  return `Step ${step + 1} of ${stepCount}, ${stepNames[step]}`;
}

export function nextHint(step: 0 | 1 | 2): string {
  if (step === 0) return 'Saves your name and email, then opens identity documents and a selfie.';
  if (step === 1) return 'Saves your ID, then opens the account we pay.';
  return 'Sends this profile to MedMate staff. You can take orders once it is cleared.';
}

export function actionLabel(step: 0 | 1 | 2): string {
  return step === 2 ? submitLabel : continueLabel;
}

export const helpLabel = 'Help';

export const helpBody = 'Stuck on a step? Email support@medmate.in and we will call you back.';

export const continueLabel = 'Save and continue';

export const submitLabel = 'Submit for review';

export const nameLabel = 'Full name (as on Aadhaar)';

export const emailLabel = 'Email';

export const emailPlaceholder = 'name@example.com';

export const emailHint = 'For payout receipts and account updates.';

export const dobLabel = 'Date of birth';

export const dobPlaceholder = 'Choose a date';

export const setDateLabel = 'Set date';

export const cancelDateLabel = 'Cancel';

export const closeDateLabel = 'Close date';

export const yearColumnLabel = 'Year';

export const monthColumnLabel = 'Month';

export const dayColumnLabel = 'Day';

export function yearChoiceLabel(year: number): string {
  return `Year ${year}`;
}

export function dayChoiceLabel(day: number): string {
  return `Day ${day}`;
}

export const dobHint = 'It will be matched with your Aadhaar. You must be 18 or older.';

export const emergencyLabel = 'Emergency contact';

export const emergencyHint = 'Called only if you press SOS or have an accident.';

export const referralLabel = 'Referral code (optional)';

export const referralPlaceholder = 'From a MedMate rider, e.g. MMIP421';

export const referralHint =
  "We check the code. If it's valid you get ₹500 after your first 50 orders.";

export const identityIntro =
  'Staff check your Aadhaar card, PAN card, and geotagged photos. There is no office visit.';

export const bankIntro =
  'Every delivered order is paid here. Money goes out every Monday, including instant cash-out.';

export const aadhaarTitle = 'Aadhaar';

export const aadhaarHint = 'Enter the number, then add a photo of the card.';

export const attachDocumentLabel = 'Attach document';

export const takePhotoLabel = 'Take photo';

export const takePhotoHint = 'Use the camera';

export const uploadLabel = 'Upload';

export const uploadHint = 'Choose a photo from your library';

export const aadhaarLabel = 'Aadhaar number';

export const panTitle = 'PAN';

export const panHint = 'Enter the number, then add a photo of the card.';

export const documentAddedLabel = 'Document added';

export const updateDocumentLabel = 'Update document';

export const panLabel = 'PAN';

export const licenceTitle = 'Driving licence';

export const licenceHint = 'Add a photo of your driving licence.';

export const rcTitle = 'Registration certificate';

export const rcHint = 'Add a photo of the vehicle RC.';

export const insuranceTitle = 'Insurance';

export const insuranceHint = 'Add a photo of the vehicle insurance.';

export const privacyNote =
  'Stored for staff review only. The app does not verify Aadhaar or PAN itself.';

export const selfieTitle = 'Your photos';

export const selfieHint = 'Add 2 to 5 photos of you. Each photo saves where you are.';

export const addSelfieLabel = 'Add photo';

export const selfieAddedLabel = 'Photos added';

export const photosOnFileLabel = 'Photos already submitted';

export function removePhotoLabel(index: number): string {
  return `Remove photo ${index + 1}`;
}

export function photoPlaceLabel(index: number, count: number): string {
  return `Photo ${index + 1} of ${count}, location saved`;
}

export const cameraDenied = 'Allow the camera or photo library to add this image.';

export const locationDenied = 'Allow location so each photo can be geotagged.';

export const consentTitle = 'Consent for police verification';

export const consentHint =
  'We apply for police clearance in your name. You cannot take orders until it is cleared.';

export const agreeLabel = 'I agree';

export const agreedLabel = 'Agreed';

export const policeWait =
  'The police check takes 3–7 days. Finish this form now. You go online only after it is cleared.';

export const policeWhy =
  'You will visit elderly and unwell people at home. This check protects them and you.';

export const bankCardTitle = 'Choose how you get paid';

export const bankKindLabel = 'Bank account';

export const upiKindLabel = 'UPI';

export const holderLabel = 'Account holder';

export const accountLabel = 'Account number';

export const ifscLabel = 'IFSC';

export const upiLabel = 'UPI ID';

export const upiPlaceholder = 'name@upi';

export const acceptLabel = 'These payout details are mine and correct';

export const paidTitle = 'Paid every Monday';

export const paidBody =
  'Delivered orders, including instant cash-out, land in this account or UPI ID.';

export const loadingLabel = 'Loading your rider profile';

export const loadError = 'We could not load your rider profile';

export const retryLabel = 'Retry';

export const rejectedTitle = 'Fix one detail';

export const rejectedEyebrow = 'Needs a change';

export const rejectedBody =
  'Staff could not clear this profile. Update the detail below and submit it again.';

export const reviewLabel = 'What to fix';

export const rejectedFallback = 'Update the details and submit again.';

export const updateLabel = 'Update details';

export const backLabel = 'Back';
