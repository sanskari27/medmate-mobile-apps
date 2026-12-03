import type { CustomerOrder } from '../types/order-detail';
import { delay, pollPaymentConfirm } from './confirm-payment';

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
    orderId: 'ord-1',
    sessionId: 'session-1',
  },
};

describe('pollPaymentConfirm', () => {
  it('returns settled when confirm succeeds', async () => {
    const outcome = await pollPaymentConfirm(async () => ({
      ok: true,
      order: { ...pending, status: 'CONFIRMATION_PENDING' },
    }));
    expect(outcome.kind).toBe('settled');
  });

  it('returns error when confirm fails', async () => {
    const outcome = await pollPaymentConfirm(async () => ({ ok: false, error: 'down' }));
    expect(outcome).toEqual({ kind: 'error', order: null, error: 'down' });
  });

  it('waits and retries while pending then settles', async () => {
    const wait = jest.fn(async () => undefined);
    const attempt = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, order: pending })
      .mockResolvedValueOnce({
        ok: true,
        order: { ...pending, status: 'CONFIRMATION_PENDING' },
      });
    const outcome = await pollPaymentConfirm(attempt, { tries: 3, delayMs: 10, wait });
    expect(wait).toHaveBeenCalledWith(10);
    expect(outcome.kind).toBe('settled');
  });

  it('fails after pending tries are exhausted', async () => {
    const wait = jest.fn(async () => undefined);
    const outcome = await pollPaymentConfirm(async () => ({ ok: true, order: pending }), {
      tries: 2,
      wait,
    });
    expect(outcome.kind).toBe('failed');
    expect(wait).toHaveBeenCalledTimes(1);
  });

  it('returns failed when payment status is failed', async () => {
    const outcome = await pollPaymentConfirm(async () => ({
      ok: true,
      order: {
        ...pending,
        payment: { ...pending.payment!, status: 'FAILED', sessionId: null },
      },
    }));
    expect(outcome.kind).toBe('failed');
  });

  it('uses the default delay helper', async () => {
    jest.useFakeTimers();
    const pendingWait = delay(5);
    jest.advanceTimersByTime(5);
    await expect(pendingWait).resolves.toBeUndefined();
    const outcome = pollPaymentConfirm(async () => ({ ok: true, order: pending }), {
      tries: 1,
      delayMs: 5,
    });
    await expect(outcome).resolves.toMatchObject({ kind: 'failed' });
    jest.useRealTimers();
  });
});
