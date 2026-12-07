import type { IconName } from '@medmate/base-components';

import type { CustomerOrder, OrderAddress } from '../types/order-detail';
import { money } from './cart-detail';
import {
  orderPlacedBadge,
  orderPlacedBadgeCancelled,
  orderPlacedBadgeDelivered,
  orderPlacedBadgePacking,
  orderPlacedBadgeWay,
  orderPlacedCancelBody,
  orderPlacedCancelTitle,
  orderPlacedCancelledPaid,
  orderPlacedCancelledTitle,
  orderPlacedCancelledUnpaid,
  orderPlacedDeliveredHelpBody,
  orderPlacedDeliveredHelpTitle,
  orderPlacedDeliveredLine,
  orderPlacedEtaBanner,
  orderPlacedEtaSub,
  orderPlacedHappenedAccent,
  orderPlacedHappenedLead,
  orderPlacedHelpBody,
  orderPlacedHelpTitle,
  orderPlacedNextAccent,
  orderPlacedNextLead,
  orderPlacedNextPacked,
  orderPlacedNextPackedBody,
  orderPlacedNextPackedBodyOtc,
  orderPlacedNextRx,
  orderPlacedNextRxBody,
  orderPlacedNextWay,
  orderPlacedNextWayBody,
  orderPlacedPaid,
  orderPlacedPaymentLine,
  orderPlacedStatusLabel,
  orderPlacedTitle,
  orderPlacedTitleCancelled,
  orderPlacedTitleDelivered,
  orderPlacedTitlePacking,
  orderPlacedTitleWay,
  orderPlacedToPay,
  orderPlacedTotal,
  orderStatusDetail,
} from './copy';

export type OrderTimelineStep = {
  key: 'rx' | 'packed' | 'way';
  icon: IconName;
  title: string;
  body: string;
  done: boolean;
  active: boolean;
};

export const ORDER_FLOW = [
  'PRESCRIPTION_PENDING',
  'CONFIRMATION_PENDING',
  'ASSIGNING_RIDER',
  'RIDER_ASSIGNED',
  'RIDER_ARRIVED_PHARMACY',
  'RIDER_ON_THE_WAY',
  'RIDER_ARRIVED_CUSTOMER',
  'DELIVERED',
] as const;

export type OrderFlowStatus = (typeof ORDER_FLOW)[number];

export function primaryPharmacy(order: CustomerOrder) {
  return order.pharmacies[0] ?? null;
}

export function pharmacyInitials(name: string | null): string {
  if (!name) return 'MM';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]!)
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

export function orderFlowRank(status: string): number {
  return ORDER_FLOW.indexOf(status as OrderFlowStatus);
}

export function timelineSteps(order: CustomerOrder): OrderTimelineStep[] {
  const rank = orderFlowRank(order.status);
  const includeRx = needsPrescriptionStep(order);
  const packedDone = rank >= 2;
  const wayDone = rank >= ORDER_FLOW.length - 1;
  const wayActive = !wayDone && rank >= 2;

  const packed: OrderTimelineStep = {
    key: 'packed',
    icon: 'box',
    title: orderPlacedNextPacked,
    body: includeRx ? orderPlacedNextPackedBody : orderPlacedNextPackedBodyOtc,
    done: packedDone,
    active: !packedDone && (includeRx ? rank === 1 : rank >= 0 && rank <= 1),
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
      active: !rxDone && rank >= 0 && rank < 1,
    },
    packed,
    way,
  ];
}

export function statusBadge(order: CustomerOrder): string {
  return orderPlacedStatusLabel(order.status);
}

export type PlacedStage = 'placed' | 'packing' | 'way' | 'delivered' | 'cancelled';

export type PlacedHeader = {
  stage: PlacedStage;
  icon: IconName;
  badge: string;
  title: string;
  subtitle: string;
  showEta: boolean;
  showTimeline: boolean;
  timelineLead: string;
  timelineAccent: string;
  payableLabel: string;
  showKeepReady: boolean;
  helpTitle: string;
  helpBody: string;
};

export function placedStage(status: string): PlacedStage {
  switch (status) {
    case 'RIDER_ASSIGNED':
    case 'RIDER_ARRIVED_PHARMACY':
      return 'packing';
    case 'RIDER_ON_THE_WAY':
    case 'RIDER_ARRIVED_CUSTOMER':
      return 'way';
    case 'DELIVERED':
      return 'delivered';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'placed';
  }
}

function statusMoment(order: CustomerOrder, status: string): string {
  const match = [...order.events].reverse().find((event) => event.status === status);
  return formatPlacedAt(match?.occurredAt ?? order.updatedAt);
}

function orderWasPaid(order: CustomerOrder): boolean {
  return order.payment?.status === 'PAID' || order.paymentMethod !== 'COD';
}

function headerIcon(stage: PlacedStage): IconName {
  if (stage === 'packing') return 'box';
  if (stage === 'way') return 'scooter';
  if (stage === 'cancelled') return 'x';
  return 'check';
}

export function placedHeader(order: CustomerOrder): PlacedHeader {
  const stage = placedStage(order.status);
  const placedAt = formatPlacedAt(order.createdAt);
  const openCod = order.paymentMethod === 'COD' && stage !== 'delivered' && stage !== 'cancelled';
  const paid = orderWasPaid(order);
  const canCancel =
    order.status === 'PRESCRIPTION_PENDING' || order.status === 'CONFIRMATION_PENDING';
  const detail = orderStatusDetail(order.status, needsPrescriptionStep(order), order.statusNote);
  const subtitle =
    stage === 'delivered'
      ? orderPlacedDeliveredLine(statusMoment(order, 'DELIVERED'))
      : stage === 'cancelled'
        ? paid
          ? orderPlacedCancelledPaid
          : orderPlacedCancelledUnpaid
        : stage === 'placed'
          ? orderPlacedPaymentLine(order.paymentMethod, placedAt)
          : detail;
  const icon = headerIcon(stage);
  const badge =
    stage === 'packing'
      ? orderPlacedBadgePacking
      : stage === 'way'
        ? orderPlacedBadgeWay
        : stage === 'delivered'
          ? orderPlacedBadgeDelivered
          : stage === 'cancelled'
            ? orderPlacedBadgeCancelled
            : orderPlacedBadge;
  const title =
    stage === 'packing'
      ? orderPlacedTitlePacking
      : stage === 'way'
        ? orderPlacedTitleWay
        : stage === 'delivered'
          ? orderPlacedTitleDelivered
          : stage === 'cancelled'
            ? orderPlacedTitleCancelled
            : orderPlacedTitle;
  const help = canCancel
    ? { title: orderPlacedCancelTitle, body: orderPlacedCancelBody }
    : stage === 'cancelled'
      ? {
          title: orderPlacedCancelledTitle,
          body: paid ? orderPlacedCancelledPaid : orderPlacedCancelledUnpaid,
        }
      : stage === 'delivered'
        ? { title: orderPlacedDeliveredHelpTitle, body: orderPlacedDeliveredHelpBody }
        : { title: orderPlacedHelpTitle, body: orderPlacedHelpBody };

  return {
    stage,
    icon,
    badge,
    title,
    subtitle,
    showEta: stage === 'placed' || stage === 'packing' || stage === 'way',
    showTimeline: stage !== 'cancelled',
    timelineLead: stage === 'delivered' ? orderPlacedHappenedLead : orderPlacedNextLead,
    timelineAccent: stage === 'delivered' ? orderPlacedHappenedAccent : orderPlacedNextAccent,
    payableLabel: openCod
      ? orderPlacedToPay
      : paid || stage === 'delivered'
        ? orderPlacedPaid
        : orderPlacedTotal,
    showKeepReady: openCod,
    helpTitle: help.title,
    helpBody: help.body,
  };
}
