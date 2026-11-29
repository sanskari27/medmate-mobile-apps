import type { CustomerOrder } from '../types/order-detail';

export type AccountStats = {
  orders: number;
  delivered: number;
  inProgress: number;
  prescriptions: number;
};

export function accountStats(orders: CustomerOrder[], prescriptions: number): AccountStats {
  let delivered = 0;
  let inProgress = 0;
  for (const order of orders) {
    if (order.status === 'DELIVERED') delivered += 1;
    else if (order.status !== 'CANCELLED') inProgress += 1;
  }
  return {
    orders: orders.length,
    delivered,
    inProgress,
    prescriptions,
  };
}
