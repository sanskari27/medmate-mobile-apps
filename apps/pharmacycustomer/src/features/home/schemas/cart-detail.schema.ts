import { isRecord } from '../../../utils/record';
import type {
  CartDetail,
  CartLine,
  CartPrescription,
  CartStack,
  CartStackPharmacy,
  CartTotals,
  DeliveryOption,
  PaymentOption,
  PlacedOrder,
} from '../types/cart-detail';

const rejected = 'Cart could not be read';
const orderRejected = 'Order could not be read';

function fail(message: string = rejected): never {
  throw new Error(message);
}

function text(value: unknown): string {
  if (typeof value !== 'string') return fail();
  return value;
}

function textOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return text(value);
}

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') return fail();
  return value;
}

function whole(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fail();
  return value;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return whole(value);
}

function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return fail();
  return value.map((item) => (isRecord(item) ? item : fail()));
}

function texts(value: unknown): string[] {
  if (!Array.isArray(value)) return fail();
  return value.map(text);
}

function line(row: Record<string, unknown>): CartLine {
  return {
    productId: text(row.productId),
    name: text(row.name),
    image: textOrNull(row.image),
    qty: whole(row.qty),
    assignedPharmacyId: textOrNull(row.assignedPharmacyId),
    onlineMrp: textOrNull(row.onlineMrp),
    onlinePrice: textOrNull(row.onlinePrice),
    lineTotal: textOrNull(row.lineTotal),
    available: flag(row.available),
    requiresPrescription: flag(row.requiresPrescription),
  };
}

function charge(value: unknown): string {
  if (value === null || value === undefined) return '0.00';
  return isRecord(value) ? text(value.amount) : fail();
}

function stackPharmacy(row: Record<string, unknown>): CartStackPharmacy {
  return {
    pharmacyId: text(row.pharmacyId),
    name: text(row.name),
    distanceKm: numberOrNull(row.distanceKm),
    deliveryAmount: charge(row.deliveryCharge),
    payable: text(row.payable),
    problem: textOrNull(row.problem),
  };
}

function stack(row: Record<string, unknown>): CartStack {
  return {
    rank: whole(row.rank),
    pharmacyCount: whole(row.pharmacyCount),
    pharmacies: records(row.pharmacies).map(stackPharmacy),
    estimatedTotal: text(row.estimatedTotal),
    selected: flag(row.selected),
  };
}

function prescription(value: unknown): CartPrescription {
  if (!isRecord(value)) return fail();
  return {
    required: flag(value.required),
    statuses: records(value.items).map((item) => text(item.status)),
  };
}

function totals(value: unknown): CartTotals {
  if (!isRecord(value)) return fail();
  return {
    merchandise: text(value.merchandise),
    delivery: text(value.delivery),
    discount: text(value.discount),
    taxTotal: text(value.taxTotal),
    platformFee: text(value.platformFee),
    handlingFee: text(value.handlingFee),
    codFee: text(value.codFee),
    instantFee: text(value.instantFee),
    payable: text(value.payable),
  };
}

function payment(row: Record<string, unknown>): PaymentOption {
  return { type: text(row.type), enabled: flag(row.enabled), reason: textOrNull(row.reason) };
}

function delivery(row: Record<string, unknown>): DeliveryOption {
  return {
    type: text(row.type),
    enabled: flag(row.enabled),
    fee: text(row.fee),
    reason: textOrNull(row.reason),
  };
}

function coupon(value: unknown): { code: string | null; problem: string | null } {
  if (value === null || value === undefined) return { code: null, problem: null };
  if (!isRecord(value)) return fail();
  return { code: text(value.code), problem: textOrNull(value.problem) };
}

export function parseCartDetail(payload: unknown): CartDetail {
  if (!isRecord(payload)) return fail();
  const attached = coupon(payload.coupon);
  return {
    lines: records(payload.lines).map(line),
    stacks: records(payload.stacks).map(stack),
    unfulfillableItems: texts(payload.unfulfillableItems),
    couponCode: attached.code,
    couponProblem: attached.problem,
    prescription: prescription(payload.prescription),
    totals: totals(payload.totals),
    paymentMethods: records(payload.paymentMethods).map(payment),
    deliveryTypes: records(payload.deliveryTypes).map(delivery),
    selectionSource: textOrNull(payload.selectionSource),
    notice: textOrNull(payload.notice),
    checkoutAllowed: flag(payload.checkoutAllowed),
    checkoutBlockers: texts(payload.checkoutBlockers),
    paymentMethod: textOrNull(payload.paymentMethod),
    deliveryType: textOrNull(payload.deliveryType),
    prescriptionUploadId: textOrNull(payload.prescriptionUploadId),
  };
}

export function parsePlacedOrder(payload: unknown): PlacedOrder {
  if (!isRecord(payload)) return fail(orderRejected);
  try {
    return { id: text(payload.id), status: text(payload.status), payable: text(payload.payable) };
  } catch {
    return fail(orderRejected);
  }
}
