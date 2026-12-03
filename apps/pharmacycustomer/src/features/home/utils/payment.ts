import type { CustomerOrder, OrderPayment } from '../types/order-detail';

export function needsOnlinePayment(order: CustomerOrder): boolean {
  return order.status === 'PAYMENT_PENDING';
}

export function hasOpenPaymentSession(payment: OrderPayment | null | undefined): boolean {
  return Boolean(payment?.sessionId && payment.orderId && payment.environment);
}

export function cashfreeEnvironment(
  value: OrderPayment['environment'],
): 'SANDBOX' | 'PRODUCTION' {
  return value === 'production' ? 'PRODUCTION' : 'SANDBOX';
}

export function isPaymentFailed(order: CustomerOrder): boolean {
  return order.payment?.status === 'FAILED';
}

export function isPaymentSettled(order: CustomerOrder): boolean {
  return order.status !== 'PAYMENT_PENDING';
}
