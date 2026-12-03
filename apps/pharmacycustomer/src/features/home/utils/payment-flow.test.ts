import type { CustomerOrder } from '../types/order-detail';
import {
  classifyConfirmResult,
  orderDetailRoute,
  paymentNotice,
  sessionForCheckout,
  shouldConfirmReturnUrl,
  thrownNotice,
} from './payment-flow';

const pending: CustomerOrder = {
  id: 'ord-1',
  status: 'PAYMENT_PENDING',
  statusNote: null,
  paymentMethod: 'UPI',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: null,
  lines: [],
  pharmacies: [],
  address: null,
  deliveryInstructions: null,
  eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
  reward: { earned: 0, walletBalance: 0 },
  currency: 'INR',
  merchandise: '10.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '0.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '10.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: {
    provider: 'cashfree',
    status: 'PENDING',
    environment: 'sandbox',
    orderId: 'cf-1',
    sessionId: 'session-1',
  },
};

describe('payment-flow', () => {
  it('routes payment-pending orders to Payment', () => {
    expect(orderDetailRoute('PAYMENT_PENDING')).toBe('Payment');
    expect(orderDetailRoute('CONFIRMATION_PENDING')).toBe('OrderPlaced');
  });

  it('matches return URLs for Medmate or Cashfree order ids', () => {
    expect(
      shouldConfirmReturnUrl(
        'medmate-pharmacycustomer://payment/return?order_id=ord-1',
        'ord-1',
        'cf-1',
      ),
    ).toBe(true);
    expect(
      shouldConfirmReturnUrl(
        'medmate-pharmacycustomer://payment/return?order_id=cf-1',
        'ord-1',
        'cf-1',
      ),
    ).toBe(true);
    expect(
      shouldConfirmReturnUrl(
        'medmate-pharmacycustomer://payment/return?order_id=other',
        'ord-1',
        'cf-1',
      ),
    ).toBe(false);
  });

  it('classifies confirm results', () => {
    expect(classifyConfirmResult(null, 'down')).toBe('error');
    expect(classifyConfirmResult(null, null)).toBe('error');
    expect(classifyConfirmResult(pending, null)).toBe('pending');
    expect(
      classifyConfirmResult(
        { ...pending, payment: { ...pending.payment!, status: 'FAILED' } },
        null,
      ),
    ).toBe('failed');
    expect(
      classifyConfirmResult({ ...pending, status: 'CONFIRMATION_PENDING' }, null),
    ).toBe('settled');
  });

  it('returns a checkout session only while payable', () => {
    expect(sessionForCheckout(pending)?.sessionId).toBe('session-1');
    expect(sessionForCheckout({ ...pending, status: 'CONFIRMATION_PENDING' })).toBeNull();
    expect(
      sessionForCheckout({
        ...pending,
        payment: { ...pending.payment!, sessionId: null },
      }),
    ).toBeNull();
  });

  it('formats notices from payloads and thrown values', () => {
    expect(paymentNotice('down', 'fallback')).toBe('down');
    expect(paymentNotice('', 'fallback')).toBe('fallback');
    expect(paymentNotice(undefined, 'fallback')).toBe('fallback');
    expect(thrownNotice(new Error('boom'), 'fallback')).toBe('boom');
    expect(thrownNotice('nope', 'fallback')).toBe('fallback');
  });
});
