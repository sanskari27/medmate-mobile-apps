import type { CustomerOrder, OrderPayment } from '../types/order-detail';
import { paymentReturnOrderId } from '../../../services/payments';
import {
  hasOpenPaymentSession,
  isPaymentFailed,
  isPaymentSettled,
} from './payment';

export function orderDetailRoute(status: string): 'Payment' | 'OrderPlaced' {
  return status === 'PAYMENT_PENDING' ? 'Payment' : 'OrderPlaced';
}

export function shouldConfirmReturnUrl(
  url: string,
  orderId: string,
  cashfreeOrderId: string | null | undefined,
): boolean {
  const returned = paymentReturnOrderId(url);
  return returned === orderId || (cashfreeOrderId != null && returned === cashfreeOrderId);
}

export type ConfirmAttempt = 'settled' | 'failed' | 'pending' | 'error';

export function classifyConfirmResult(
  order: CustomerOrder | null,
  errorMessage: string | null,
): ConfirmAttempt {
  if (errorMessage) return 'error';
  if (!order) return 'error';
  if (isPaymentSettled(order)) return 'settled';
  if (isPaymentFailed(order)) return 'failed';
  return 'pending';
}

export function sessionForCheckout(order: CustomerOrder): OrderPayment | null {
  if (isPaymentSettled(order)) return null;
  if (!hasOpenPaymentSession(order.payment) || !order.payment) return null;
  return order.payment;
}

export function paymentNotice(payload: unknown, fallback: string): string {
  return typeof payload === 'string' && payload.length > 0 ? payload : fallback;
}

export function thrownNotice(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
