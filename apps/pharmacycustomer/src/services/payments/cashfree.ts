import { CFEnvironment, CFSession } from 'cashfree-pg-api-contract';
import {
  CFPaymentGatewayService,
  type CFErrorResponse,
} from 'react-native-cashfree-pg-sdk';

import type { OrderPayment } from '../../features/home/types/order-detail';

export type CashfreeCallback = {
  onVerify(orderId: string): void;
  onError(error: CFErrorResponse, orderId: string): void;
};

export function bindCashfreeCallback(callback: CashfreeCallback): void {
  CFPaymentGatewayService.setCallback(callback);
}

export function unbindCashfreeCallback(): void {
  CFPaymentGatewayService.removeCallback();
}

export function openCashfreeCheckout(payment: OrderPayment): void {
  if (!payment.sessionId) {
    throw new Error('Payment session is missing');
  }
  const environment =
    payment.environment === 'production' ? CFEnvironment.PRODUCTION : CFEnvironment.SANDBOX;
  const session = new CFSession(payment.sessionId, payment.orderId, environment);
  CFPaymentGatewayService.doWebPayment(session);
}

export function paymentReturnOrderId(url: string): string | null {
  if (!url.startsWith('medmate-pharmacycustomer:')) return null;
  if (!url.includes('payment/return')) return null;
  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1) : '';
  const orderId = new URLSearchParams(query).get('order_id');
  return orderId && orderId.length > 0 ? orderId : null;
}
