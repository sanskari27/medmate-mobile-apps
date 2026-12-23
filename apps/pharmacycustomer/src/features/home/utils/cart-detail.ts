import type { CartDetail, CartStack } from '../types/cart-detail';

export const emptyCartDetail: CartDetail = {
  lines: [],
  stacks: [],
  unfulfillableItems: [],
  couponCode: null,
  couponProblem: null,
  prescription: { required: false, statuses: [] },
  totals: {
    merchandise: '0.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '0.00',
    handlingFee: '0.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '0.00',
  },
  paymentMethods: [],
  deliveryTypes: [],
  selectionSource: null,
  notice: null,
  checkoutAllowed: false,
  checkoutBlockers: [],
  paymentMethod: null,
  deliveryType: null,
  prescriptionUploadId: null,
  opensAt: null,
};

export function stackIds(stack: CartStack): string[] {
  return stack.pharmacies.map((pharmacy) => pharmacy.pharmacyId);
}

export function selectedPharmacyIds(cart: CartDetail): string[] {
  const stack = cart.stacks.find((item) => item.selected);
  return stack ? stackIds(stack) : [];
}

export function stackTitle(stack: CartStack): string {
  return stack.pharmacies.map((pharmacy) => pharmacy.name).join(' + ');
}

export function stackDistance(stack: CartStack): number | null {
  const distances = stack.pharmacies.flatMap((pharmacy) =>
    pharmacy.distanceKm === null ? [] : [pharmacy.distanceKm],
  );
  if (distances.length === 0) return null;
  return Math.max(...distances);
}

export function stackDelivery(stack: CartStack): number {
  return stack.pharmacies.reduce((sum, pharmacy) => sum + Number(pharmacy.deliveryAmount), 0);
}

export function stackInitials(stack: CartStack): string {
  return stack.pharmacies
    .map((pharmacy) => pharmacy.name.trim().charAt(0).toUpperCase())
    .join('')
    .slice(0, 2);
}

export function money(amount: string): string {
  const value = Number(amount);
  const fixed = value.toFixed(2);
  return `₹${fixed.endsWith('.00') ? fixed.slice(0, -3) : fixed}`;
}

export function isZero(amount: string): boolean {
  return Number(amount) === 0;
}

export function itemCount(lines: { qty: number }[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function savings(
  lines: { qty: number; onlineMrp: string | null; onlinePrice: string | null }[],
): number {
  return lines.reduce((sum, line) => {
    if (line.onlineMrp === null || line.onlinePrice === null) return sum;
    const gap = Number(line.onlineMrp) - Number(line.onlinePrice);
    return gap > 0 ? sum + gap * line.qty : sum;
  }, 0);
}

export type BlockerStep = 'cart' | 'pharmacy' | 'rx' | 'pay';

/** Pending Rx is enough to place: a pharmacist checks it after checkout, then the pharmacy accepts the order. */
export function rxAttachedForCheckout(cart: CartDetail): boolean {
  if (cart.prescriptionUploadId === null) return false;
  if (cart.prescription.statuses.includes('REJECTED')) return false;
  return (
    cart.prescription.statuses.includes('PENDING_VERIFICATION') ||
    cart.prescription.statuses.includes('VERIFIED')
  );
}

export function effectiveCheckoutBlockers(cart: CartDetail): string[] {
  if (!rxAttachedForCheckout(cart)) return cart.checkoutBlockers;
  return cart.checkoutBlockers.filter((blocker) => blocker !== 'PRESCRIPTION_REQUIRED');
}

export function placeOrderAllowed(cart: CartDetail): boolean {
  if (cart.lines.length === 0) return false;
  if (cart.checkoutAllowed) return true;
  return effectiveCheckoutBlockers(cart).length === 0;
}

export function stepsDone(blockers: string[], empty: boolean): Record<BlockerStep, boolean> {
  const has = (key: string) => blockers.includes(key);
  return {
    cart: !empty && !has('EMPTY_CART'),
    pharmacy: !empty && !has('NO_STACK') && !has('SELECT_ADDRESS') && !has('PHARMACY_CLOSED'),
    rx: !empty && !has('PRESCRIPTION_REQUIRED'),
    pay: !empty && !has('SELECT_PAYMENT_METHOD') && !has('SELECT_DELIVERY_TYPE'),
  };
}
