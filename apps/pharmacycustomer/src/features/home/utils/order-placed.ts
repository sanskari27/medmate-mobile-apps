import type { IconName } from '@medmate/base-components';

import type { CustomerOrder, OrderAddress } from '../types/order-detail';
import { money } from './cart-detail';
import {
  orderPlacedEtaBanner,
  orderPlacedEtaSub,
  orderPlacedNextPacked,
  orderPlacedNextPackedBody,
  orderPlacedNextPackedBodyOtc,
  orderPlacedNextRx,
  orderPlacedNextRxBody,
  orderPlacedNextWay,
  orderPlacedNextWayBody,
  orderPlacedStatusLabel,
} from './copy';

export type OrderTimelineStep = {
  key: 'rx' | 'packed' | 'way';
  icon: IconName;
  title: string;
  body: string;
  done: boolean;
  active: boolean;
};

const FLOW = [
  'CONFIRMATION_PENDING',
  'ORDER_CONFIRMED',
  'RIDER_ASSIGNED',
  'RIDER_ON_THE_WAY',
  'DELIVERED',
] as const;

export function primaryPharmacy(order: CustomerOrder) {
  return order.pharmacies[0] ?? null;
}

export function pharmacyInitials(name: string | null): string {
  if (!name) return 'MM';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function formatOrderAddress(address: OrderAddress): string {
  const bits = [
    address.label ? address.label.charAt(0).toUpperCase() + address.label.slice(1) : null,
    address.line1,
    address.line2,
    address.landmark,
    address.city,
    address.pincode,
  ].filter((bit): bit is string => Boolean(bit && bit.trim()));
  return bits.join(', ');
}

export function formatPlacedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function etaLabel(order: CustomerOrder): string | null {
  const low = order.eta.minutesLow;
  const high = order.eta.minutesHigh;
  if (low === null || high === null) return null;
  return orderPlacedEtaBanner(low, high);
}

export function etaSubtitle(order: CustomerOrder): string {
  return orderPlacedEtaSub(order.deliveryType);
}

export function deliveryTypeLabel(type: string): string {
  if (type === 'INSTANT') return 'Instant';
  if (type === 'STANDARD') return 'Standard';
  return type;
}

export function deliveryFeeLabel(order: CustomerOrder): string {
  const kind = deliveryTypeLabel(order.deliveryType);
  if (Number(order.delivery) === 0) return `${kind} (No delivery fee)`;
  return `${kind} (${money(order.delivery)})`;
}

export function paymentMethodLabel(method: string): string {
  if (method === 'COD') return 'Cash on Delivery';
  return method;
}

export function needsPrescriptionStep(order: CustomerOrder): boolean {
  return order.lines.some((line) => line.requiresPrescription);
}

export function timelineSteps(order: CustomerOrder): OrderTimelineStep[] {
  const index = FLOW.indexOf(order.status as (typeof FLOW)[number]);
  const rank = index < 0 ? 0 : index;
  const includeRx = needsPrescriptionStep(order);
  const packedDone = rank >= 2;
  const wayDone = rank >= 4;
  const wayActive = !wayDone && rank >= 2;

  const packed: OrderTimelineStep = {
    key: 'packed',
    icon: 'box',
    title: orderPlacedNextPacked,
    body: includeRx ? orderPlacedNextPackedBody : orderPlacedNextPackedBodyOtc,
    done: packedDone,
    active: !packedDone && (includeRx ? rank === 1 : rank <= 1),
  };
  const way: OrderTimelineStep = {
    key: 'way',
    icon: 'scooter',
    title: orderPlacedNextWay,
    body: orderPlacedNextWayBody,
    done: wayDone,
    active: wayActive,
  };

  if (!includeRx) {
    return [packed, way];
  }

  const rxDone = rank >= 1 || order.status === 'CANCELLED';
  return [
    {
      key: 'rx',
      icon: 'steth',
      title: orderPlacedNextRx,
      body: orderPlacedNextRxBody,
      done: rxDone,
      active: !rxDone && rank === 0,
    },
    packed,
    way,
  ];
}

export function statusBadge(order: CustomerOrder): string {
  return orderPlacedStatusLabel(order.status);
}
