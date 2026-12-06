import type { IconName } from '@medmate/base-components';

import type { CustomerOrder, OrderListStats } from '../types/order-detail';
import {
  orderStatusDetail,
  orderPlacedStatusLabel,
  ordersEmpty,
  ordersEmptyActive,
  ordersEmptyCancelled,
  ordersEmptyDelivered,
  ordersTabActive,
  ordersTabAll,
  ordersTabCancelled,
  ordersTabDelivered,
  ordersTrackOrder,
  ordersViewOrder,
} from './copy';
import { money } from './cart-detail';
import {
  deliveryTypeLabel,
  needsPrescriptionStep,
  orderFlowRank,
  ORDER_FLOW,
  paymentMethodLabel,
  pharmacyInitials,
  primaryPharmacy,
} from './order-placed';

export type OrdersTab = 'active' | 'delivered' | 'cancelled' | 'all';

export type OrdersMonthGroup = {
  key: string;
  label: string;
  orders: CustomerOrder[];
};

export const emptyOrderStats: OrderListStats = {
  orders: 0,
  active: 0,
  spentOnDelivered: '0.00',
};

export function isActiveStatus(status: string): boolean {
  return status !== 'DELIVERED' && status !== 'CANCELLED';
}

export function ordersTabCounts(orders: CustomerOrder[]): Record<OrdersTab, number> {
  let active = 0;
  let delivered = 0;
  let cancelled = 0;
  for (const order of orders) {
    if (order.status === 'DELIVERED') delivered += 1;
    else if (order.status === 'CANCELLED') cancelled += 1;
    else active += 1;
  }
  return { active, delivered, cancelled, all: orders.length };
}

export function filterOrdersByTab(orders: CustomerOrder[], tab: OrdersTab): CustomerOrder[] {
  if (tab === 'all') return orders;
  if (tab === 'delivered') return orders.filter((order) => order.status === 'DELIVERED');
  if (tab === 'cancelled') return orders.filter((order) => order.status === 'CANCELLED');
  return orders.filter((order) => isActiveStatus(order.status));
}

export function ordersEmptyForTab(tab: OrdersTab): string {
  switch (tab) {
    case 'active':
      return ordersEmptyActive;
    case 'delivered':
      return ordersEmptyDelivered;
    case 'cancelled':
      return ordersEmptyCancelled;
    default:
      return ordersEmpty;
  }
}

export function tabTitle(tab: OrdersTab): string {
  switch (tab) {
    case 'active':
      return ordersTabActive;
    case 'delivered':
      return ordersTabDelivered;
    case 'cancelled':
      return ordersTabCancelled;
    default:
      return ordersTabAll;
  }
}

export type CheckoutCluster = {
  key: string;
  shared: boolean;
  orders: CustomerOrder[];
};

/** Orders created from one payment. Absent when the checkout used a single pharmacy. */
export function checkoutKey(order: CustomerOrder): string | null {
  const ids = order.checkoutOrderIds ?? [];
  if (ids.length < 2) return null;
  return [...ids].sort().join('|');
}

/** Keeps list order and only groups pharmacy orders that sit next to each other. */
export function clusterCheckoutOrders(orders: CustomerOrder[]): CheckoutCluster[] {
  const clusters: CheckoutCluster[] = [];
  for (const order of orders) {
    const key = checkoutKey(order);
    const last = clusters[clusters.length - 1];
    if (last && key !== null && last.key === key) {
      last.orders.push(order);
      continue;
    }
    clusters.push({ key: key ?? order.id, shared: key !== null, orders: [order] });
  }
  return clusters;
}

export function sumPayables(orders: CustomerOrder[]): string {
  const paise = orders.reduce((total, order) => total + toPaise(order.payable), 0);
  const sign = paise < 0 ? '-' : '';
  const absolute = Math.abs(paise);
  const whole = Math.floor(absolute / 100);
  const cents = String(absolute % 100).padStart(2, '0');
  return `${sign}${whole}.${cents}`;
}

function toPaise(amount: string): number {
  const negative = amount.trim().startsWith('-');
  const parts = amount.replace('-', '').split('.');
  const whole = parts[0] || '0';
  const frac = parts[1] ?? '';
  const cents = Number((frac + '00').slice(0, 2));
  const value = Number(whole) * 100 + (Number.isFinite(cents) ? cents : 0);
  if (!Number.isFinite(value)) return 0;
  return negative ? -value : value;
}

export function groupOrdersByMonth(orders: CustomerOrder[]): OrdersMonthGroup[] {
  const groups = new Map<string, OrdersMonthGroup>();
  for (const order of orders) {
    const date = new Date(order.createdAt);
    const key = Number.isNaN(date.getTime())
      ? order.createdAt.slice(0, 7)
      : `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = Number.isNaN(date.getTime())
      ? key.toUpperCase()
      : date
          .toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
          .toUpperCase();
    const existing = groups.get(key);
    if (existing) existing.orders.push(order);
    else groups.set(key, { key, label, orders: [order] });
  }
  return [...groups.values()];
}

export function orderProgressFilled(status: string): number {
  if (status === 'CANCELLED') return 0;
  const rank = orderFlowRank(status);
  if (rank < 0) return 0;
  return rank + 1;
}

export function orderProgressTotal(): number {
  return ORDER_FLOW.length;
}

export function orderStatusIcon(status: string): IconName {
  switch (status) {
    case 'DELIVERED':
      return 'check';
    case 'CANCELLED':
      return 'alert';
    case 'RIDER_ON_THE_WAY':
    case 'RIDER_ARRIVED_CUSTOMER':
    case 'RIDER_ARRIVED_PHARMACY':
    case 'RIDER_ASSIGNED':
    case 'ASSIGNING_RIDER':
      return 'scooter';
    default:
      return 'clock';
  }
}

export function orderCardPrimaryLabel(status: string): string {
  return isActiveStatus(status) ? ordersTrackOrder : ordersViewOrder;
}

export function orderCardSummary(order: CustomerOrder): string {
  const items = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const unit = items === 1 ? 'item' : 'items';
  return `${items} ${unit} · ${paymentMethodLabel(order.paymentMethod)} · ${deliveryTypeLabel(order.deliveryType)}`;
}

export function orderItemNames(order: CustomerOrder): string {
  return order.lines.map((line) => line.name).join(', ');
}

export function orderNeedsRx(order: CustomerOrder): boolean {
  return needsPrescriptionStep(order);
}

export function orderStatusSubcopy(order: CustomerOrder): string {
  return orderStatusDetail(order.status, orderNeedsRx(order), order.statusNote);
}

export function orderPharmacyLabel(order: CustomerOrder): string {
  return primaryPharmacy(order)?.name ?? 'Pharmacy';
}

export function orderPharmacyMark(order: CustomerOrder): string {
  return pharmacyInitials(primaryPharmacy(order)?.name ?? null);
}

export function orderPayableLabel(order: CustomerOrder): string {
  return money(order.payable);
}

export function formatOrderWhen(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const time = date.toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const startThat = new Date(date);
  startThat.setHours(0, 0, 0, 0);
  const dayMs = 24 * 60 * 60 * 1000;
  const diff = Math.round((startToday.getTime() - startThat.getTime()) / dayMs);
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function orderCardA11y(order: CustomerOrder): string {
  return `${orderPlacedStatusLabel(order.status)}. ${orderPharmacyLabel(order)}`;
}
