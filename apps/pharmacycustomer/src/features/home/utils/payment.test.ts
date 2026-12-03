import type { CustomerOrder } from '../types/order-detail';
import {
  cashfreeEnvironment,
  hasOpenPaymentSession,
  isPaymentFailed,
  isPaymentSettled,
  needsOnlinePayment,
} from './payment';

const base: CustomerOrder = {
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
    orderId: 'ord-1',
    sessionId: 'session-1',
  },
};

describe('payment helpers', () => {
  it('detects pending online payment and open sessions', () => {
    expect(needsOnlinePayment(base)).toBe(true);
    expect(hasOpenPaymentSession(base.payment)).toBe(true);
    expect(hasOpenPaymentSession(null)).toBe(false);
    expect(hasOpenPaymentSession({ ...base.payment!, sessionId: null })).toBe(false);
    expect(isPaymentSettled(base)).toBe(false);
    expect(isPaymentFailed(base)).toBe(false);
  });

  it('maps environments and failed payments', () => {
    expect(cashfreeEnvironment('sandbox')).toBe('SANDBOX');
    expect(cashfreeEnvironment('production')).toBe('PRODUCTION');
    expect(isPaymentFailed({ ...base, payment: { ...base.payment!, status: 'FAILED' } })).toBe(
      true,
    );
    expect(isPaymentSettled({ ...base, status: 'CONFIRMATION_PENDING' })).toBe(true);
  });
});
