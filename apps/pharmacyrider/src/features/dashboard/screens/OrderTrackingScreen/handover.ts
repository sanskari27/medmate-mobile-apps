export const deliveryOtpIncorrect = 'Delivery OTP is incorrect';

export const deliveryOtpLocked = 'Delivery OTP is locked';

export type HandoverCheck = 'otp' | 'payment' | 'receiver' | 'photoId' | 'photo';

export type HandoverProgress = Record<HandoverCheck, boolean>;

export type ReceiverChoice = 'customer' | 'family';

export const familyNameMax = 80;

export type DeliveryReceiver = {
  receiver: ReceiverChoice;
  receiverName: string | null;
};

export type PhotoIdKind = 'aadhaar' | 'licence' | 'voter';

export function handoverChecks(
  requiresPrescription: boolean,
  cashOnDelivery: boolean,
): HandoverCheck[] {
  const checks: HandoverCheck[] = ['otp', 'receiver'];
  if (requiresPrescription) checks.push('photoId');
  checks.push('photo');
  if (cashOnDelivery) checks.push('payment');
  return checks;
}

export function handoverDoneCount(
  checks: readonly HandoverCheck[],
  progress: HandoverProgress,
): number {
  return checks.reduce((count, check) => count + (progress[check] ? 1 : 0), 0);
}

export function handoverFocus(
  checks: readonly HandoverCheck[],
  progress: HandoverProgress,
  opened: HandoverCheck | null,
): HandoverCheck | null {
  if (opened && checks.includes(opened)) return opened;
  return checks.find((check) => !progress[check]) ?? null;
}

export function digitsOnly(value: string, length: number): string {
  return value.replace(/\D/g, '').slice(0, length);
}

export function otpAccepted(code: string): boolean {
  return /^\d{4}$/.test(code);
}

export function otpRefusal(detail: string): boolean {
  return detail === deliveryOtpIncorrect || detail === deliveryOtpLocked;
}

export function otpRejected(code: string, refused: boolean): boolean {
  return refused && otpAccepted(code);
}

export function idReady(digits: string, matched: boolean): boolean {
  return /^\d{4}$/.test(digits) && matched;
}

export function receiverReady(choice: ReceiverChoice | null, familyName: string): boolean {
  if (choice === 'customer') return true;
  if (choice === 'family') return receiverNameValue(familyName).length > 0;
  return false;
}

export function receiverNameValue(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, familyNameMax);
}

export function deliveryReceiver(
  choice: ReceiverChoice | null,
  familyName: string,
): DeliveryReceiver {
  if (choice === 'family') {
    return { receiver: 'family', receiverName: receiverNameValue(familyName) };
  }
  return { receiver: 'customer', receiverName: null };
}

export function givenName(name: string, fallback: string): string {
  const first = name
    .trim()
    .split(/\s+/)
    .find((part) => part.length > 0);
  return first ?? fallback;
}

export function rupees(payable: string): string {
  const amount = Number(payable);
  if (!Number.isFinite(amount)) return `₹${payable}`;
  const shown = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `₹${shown}`;
}
