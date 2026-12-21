import { publishPaymentCollected, resetOrderRefresh } from '../../../../services/push/target';
import {
  collectionPollMs,
  collectionWait,
  parseDoorstepPayment,
  startCollectionWatch,
  type DoorstepPayment,
} from './collection';

describe('doorstep collection', () => {
  afterEach(() => {
    resetOrderRefresh();
  });

  it('reads a pending QR and a paid result', () => {
    expect(
      parseDoorstepPayment({ status: 'PENDING', qrcode: 'data:image/png;base64,abc' }),
    ).toEqual({
      status: 'PENDING',
      qrcode: 'data:image/png;base64,abc',
    });
    expect(parseDoorstepPayment({ status: 'PAID', qrcode: null })).toEqual({
      status: 'PAID',
      qrcode: null,
    });
    expect(parseDoorstepPayment({ status: 'PENDING', qrcode: '' }).qrcode).toBeNull();
    expect(() => parseDoorstepPayment({ status: 'PENDING', qrcode: 1 })).toThrow(
      'Payment was not accepted',
    );
    expect(() => parseDoorstepPayment({ status: 'NOPE' })).toThrow('Payment was not accepted');
    expect(() => parseDoorstepPayment(null)).toThrow('Payment was not accepted');
    expect(parseDoorstepPayment({ paymentStatus: 'PAID' })).toEqual({
      status: 'PAID',
      qrcode: null,
    });
    expect(parseDoorstepPayment({ paymentStatus: 'PENDING' })).toEqual({
      status: 'PENDING',
      qrcode: null,
    });
    expect(parseDoorstepPayment({ paymentStatus: 'FAILED' })).toEqual({
      status: 'PENDING',
      qrcode: null,
    });
  });

  it('polls every 10 seconds only when this phone has no push token', async () => {
    expect(collectionWait(false, 'PENDING')).toBe(collectionPollMs);
    expect(collectionWait(true, 'PENDING')).toBeNull();
    expect(collectionWait(false, 'PAID')).toBeNull();

    const queued: Array<() => void> = [];
    const collect = jest
      .fn()
      .mockResolvedValueOnce({ status: 'PENDING' as const, qrcode: 'qr' })
      .mockResolvedValueOnce({ status: 'PENDING', qrcode: 'qr' })
      .mockResolvedValue({ status: 'PAID', qrcode: null });
    const seen: string[] = [];
    const stop = startCollectionWatch({
      collect,
      registered: () => false,
      orderId: 'order-1',
      subscribe: () => () => undefined,
      schedule: (callback) => {
        queued.push(callback);
        return () => undefined;
      },
      onPayment: (payment) => seen.push(payment.status),
      onError: () => undefined,
    });
    await Promise.resolve();
    expect(collect).toHaveBeenCalledTimes(1);
    expect(queued).toHaveLength(1);
    queued[0]?.();
    await Promise.resolve();
    expect(collect).toHaveBeenCalledTimes(2);
    queued[1]?.();
    await Promise.resolve();
    expect(seen).toEqual(['PENDING', 'PENDING', 'PAID']);
    expect(queued).toHaveLength(2);
    stop();
  });

  it('refreshes at once when payment is collected and does not poll a registered phone', async () => {
    const collect = jest
      .fn()
      .mockResolvedValueOnce({ status: 'PENDING', qrcode: 'qr' })
      .mockResolvedValueOnce({ status: 'PAID', qrcode: null });
    const queued: Array<() => void> = [];
    const seen: string[] = [];
    startCollectionWatch({
      collect,
      registered: () => true,
      orderId: 'order-1',
      subscribe: (listener) => {
        const stop = () => undefined;
        publishPaymentCollected('other');
        listener('order-1');
        return stop;
      },
      schedule: (callback) => {
        queued.push(callback);
        return () => undefined;
      },
      onPayment: (payment) => seen.push(payment.status),
      onError: () => undefined,
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(queued).toHaveLength(0);
    expect(collect).toHaveBeenCalledTimes(2);
    expect(seen).toEqual(['PENDING', 'PAID']);
  });

  it('reports a failed collection', async () => {
    const failed = jest.fn();
    startCollectionWatch({
      collect: async () => {
        throw new Error('offline');
      },
      registered: () => false,
      orderId: 'order-1',
      subscribe: () => () => undefined,
      onPayment: () => undefined,
      onError: failed,
    });
    await Promise.resolve();
    expect(failed).toHaveBeenCalled();
  });

  it('drops a result that arrives after the rider leaves', async () => {
    let resolveCollect: (payment: DoorstepPayment) => void = () => undefined;
    let listener: (orderId: string) => void = () => undefined;
    const onPayment = jest.fn();
    const stop = startCollectionWatch({
      collect: () =>
        new Promise((resolve) => {
          resolveCollect = resolve;
        }),
      registered: () => false,
      orderId: 'order-1',
      subscribe: (next) => {
        listener = next;
        return () => undefined;
      },
      onPayment,
      onError: () => undefined,
    });
    listener('other-order');
    stop();
    resolveCollect({ status: 'PENDING', qrcode: 'data:image/png;base64,abc' });
    await Promise.resolve();
    expect(onPayment).not.toHaveBeenCalled();
  });

  it('drops a failure that arrives after the rider leaves', async () => {
    let rejectCollect: (error: Error) => void = () => undefined;
    const onError = jest.fn();
    const stop = startCollectionWatch({
      collect: () =>
        new Promise((_, reject) => {
          rejectCollect = reject;
        }),
      registered: () => true,
      orderId: 'order-1',
      subscribe: () => () => undefined,
      onPayment: () => undefined,
      onError,
    });
    stop();
    rejectCollect(new Error('offline'));
    await Promise.resolve();
    expect(onError).not.toHaveBeenCalled();
  });
});
