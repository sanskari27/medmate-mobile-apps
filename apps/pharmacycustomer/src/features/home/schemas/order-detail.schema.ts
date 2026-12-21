import { isRecord } from '../../../utils/record';
import type {
  CustomerOrder,
  CustomerOrderList,
  OrderAddress,
  OrderCustomer,
  OrderEta,
  OrderEvent,
  OrderLine,
  OrderListStats,
  OrderPayment,
  OrderPharmacy,
  OrderReward,
  OrderRider,
} from '../types/order-detail';

const rejected = 'Order could not be read';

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
  if (typeof value !== 'number' || !Number.isFinite(value)) return fail();
  return value;
}

function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return fail();
  return value.map((item) => (isRecord(item) ? item : fail()));
}

function instant(value: unknown): string {
  if (typeof value === 'string') return value;
  return fail();
}

function checkoutOrderIds(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value)) return fail();
  return value.map(text);
}

function money(row: Record<string, unknown>, key: string, alias: string): string {
  const primary = row[key];
  if (typeof primary === 'string') return primary;
  const fallback = row[alias];
  if (typeof fallback === 'string') return fallback;
  return fail();
}

function moneyOr(row: Record<string, unknown>, key: string, fallback: string): string {
  const value = row[key];
  return typeof value === 'string' ? value : fallback;
}

function line(row: Record<string, unknown>): OrderLine {
  return {
    id: textOrNull(row.id),
    orderId: textOrNull(row.orderId),
    pharmacyId: text(row.pharmacyId),
    productId: text(row.productId),
    name: text(row.name),
    image: textOrNull(row.image),
    qty: whole(row.qty),
    unitPrice: text(row.unitPrice),
    lineTotal: text(row.lineTotal),
    requiresPrescription: flag(row.requiresPrescription),
  };
}

function pharmacy(row: Record<string, unknown>): OrderPharmacy {
  const delivery =
    typeof row.deliveryFee === 'string'
      ? row.deliveryFee
      : typeof row.delivery === 'string'
        ? row.delivery
        : '0.00';
  return {
    orderId: textOrNull(row.orderId),
    pharmacyId: text(row.pharmacyId),
    name: textOrNull(row.name),
    distanceKm: numberOrNull(row.distanceKm),
    drugLicenceNo: textOrNull(row.drugLicenceNo),
    pharmacistName: textOrNull(row.pharmacistName),
    merchandise: text(row.merchandise),
    delivery,
    discount: text(row.discount),
    payable: text(row.payable),
    platformFee: moneyOr(row, 'platformFee', '0.00'),
    extraFee: moneyOr(row, 'extraFee', '0.00'),
    walletSpent: typeof row.walletSpent === 'number' ? row.walletSpent : 0,
    phone: textOrNull(row.phone),
    address: textOrNull(row.address),
    city: textOrNull(row.city),
    latitude: numberOrNull(row.latitude),
    longitude: numberOrNull(row.longitude),
  };
}

function event(row: Record<string, unknown>): OrderEvent {
  return {
    status: text(row.status),
    occurredAt: instant(row.occurredAt),
  };
}

function address(value: unknown): OrderAddress | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return fail();
  return {
    label: text(value.label),
    line1: text(value.line1),
    line2: textOrNull(value.line2),
    landmark: textOrNull(value.landmark),
    city: text(value.city),
    pincode: text(value.pincode),
    receiverName: text(value.receiverName),
    receiverPhone: text(value.receiverPhone),
    latitude: numberOrNull(value.latitude),
    longitude: numberOrNull(value.longitude),
  };
}

function rider(value: unknown): OrderRider | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return fail();
  return {
    accountId: textOrNull(value.accountId),
    phone: textOrNull(value.phone),
    displayName: textOrNull(value.displayName),
  };
}

function customer(value: unknown): OrderCustomer | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return fail();
  return {
    accountId: textOrNull(value.accountId),
    phone: textOrNull(value.phone),
    displayName: textOrNull(value.displayName),
  };
}

function eta(value: unknown): OrderEta {
  if (value === null || value === undefined) {
    return { distanceKm: null, minutesLow: null, minutesHigh: null };
  }
  if (!isRecord(value)) return fail();
  return {
    distanceKm: numberOrNull(value.distanceKm),
    minutesLow: numberOrNull(value.minutesLow),
    minutesHigh: numberOrNull(value.minutesHigh),
  };
}

function reward(value: unknown): OrderReward {
  if (value === null || value === undefined) {
    return { earned: 0, walletBalance: 0 };
  }
  if (!isRecord(value)) return fail();
  return {
    earned: whole(value.earned),
    walletBalance: whole(value.walletBalance),
  };
}

function payment(value: unknown): OrderPayment | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return fail();
  const raw = value.environment;
  const environment = raw === 'sandbox' || raw === 'production' ? raw : raw == null ? null : fail();
  return {
    provider: text(value.provider),
    status: text(value.status),
    environment,
    orderId: text(value.orderId),
    sessionId: textOrNull(value.sessionId),
  };
}

export function parseCustomerOrder(payload: unknown): CustomerOrder {
  if (!isRecord(payload)) return fail();
  try {
    return {
      id: text(payload.id),
      status: text(payload.status),
      statusNote: textOrNull(payload.statusNote),
      paymentMethod: text(payload.paymentMethod),
      deliveryType: text(payload.deliveryType),
      couponCode: textOrNull(payload.couponCode),
      prescriptionUploadId: textOrNull(payload.prescriptionUploadId),
      prescriptionFileName: textOrNull(payload.prescriptionFileName),
      prescriptionContentType: textOrNull(payload.prescriptionContentType),
      paymentStatus: textOrNull(payload.paymentStatus),
      lines: records(payload.lines).map(line),
      pharmacies: records(payload.pharmacies).map(pharmacy),
      address: address(payload.address),
      customer: customer(payload.customer),
      deliveryInstructions: textOrNull(payload.deliveryInstructions),
      eta: eta(payload.eta),
      reward: reward(payload.reward),
      currency: text(payload.currency),
      merchandise: text(payload.merchandise),
      delivery: money(payload, 'deliveryFee', 'delivery'),
      deliveryFee: money(payload, 'deliveryFee', 'delivery'),
      discount: text(payload.discount),
      taxTotal: text(payload.taxTotal),
      platformFee: text(payload.platformFee),
      extraFee: moneyOr(payload, 'extraFee', '0.00'),
      handlingFee: text(payload.handlingFee),
      codFee: text(payload.codFee),
      instantFee: text(payload.instantFee),
      payable: text(payload.payable),
      walletSpent: typeof payload.walletSpent === 'number' ? payload.walletSpent : 0,
      createdAt: instant(payload.createdAt),
      updatedAt: instant(payload.updatedAt),
      events: records(payload.events).map(event),
      payment: payment(payload.payment),
      checkoutOrderIds: checkoutOrderIds(payload.checkoutOrderIds),
      rider: rider(payload.rider),
      deliveryOtp: textOrNull(payload.deliveryOtp),
      deliveryOtpMatched: payload.deliveryOtpMatched === true,
      handedTo: textOrNull(payload.handedTo),
      handedToName: textOrNull(payload.handedToName),
    };
  } catch {
    return fail();
  }
}

function stats(value: unknown): OrderListStats {
  if (!isRecord(value)) return fail();
  return {
    orders: whole(value.orders),
    active: whole(value.active),
    spentOnDelivered: text(value.spentOnDelivered),
  };
}

export function parseOrderList(payload: unknown): CustomerOrderList {
  if (!isRecord(payload)) return fail();
  return {
    orders: records(payload.orders).map(parseCustomerOrder),
    stats: stats(payload.stats),
  };
}

export function parsePlacedOrder(payload: unknown): CustomerOrder {
  if (isRecord(payload) && Array.isArray(payload.orders)) {
    const first = payload.orders[0];
    if (!first) return fail();
    return parseCustomerOrder(first);
  }
  return parseCustomerOrder(payload);
}
