import { ApiError } from '../../../../services/api/problem';
import { isRecord } from '../../../../utils/record';

export const collectionPollMs = 10_000;

export type DoorstepPayment = {
  status: 'PAID' | 'PENDING';
  qrcode: string | null;
};

export function parseDoorstepPayment(value: unknown): DoorstepPayment {
  if (!isRecord(value)) {
    throw new ApiError(500, 'Unexpected response', 'Payment was not accepted');
  }
  if (value.paymentStatus === 'PAID' || value.status === 'PAID') {
    return { status: 'PAID', qrcode: null };
  }
  if (value.paymentStatus === 'PENDING' || value.status === 'PENDING' || 'paymentStatus' in value) {
    if (value.qrcode != null && typeof value.qrcode !== 'string') {
      throw new ApiError(500, 'Unexpected response', 'Payment was not accepted');
    }
    const qrcode =
      typeof value.qrcode === 'string' && value.qrcode.length > 0 ? value.qrcode : null;
    return { status: 'PENDING', qrcode };
  }
  throw new ApiError(500, 'Unexpected response', 'Payment was not accepted');
}

/** How long to wait before asking again. A registered phone waits for the payment push. */
export function collectionWait(
  registered: boolean,
  status: DoorstepPayment['status'],
): number | null {
  if (status === 'PAID' || registered) return null;
  return collectionPollMs;
}

export function startCollectionWatch(options: {
  collect: () => Promise<DoorstepPayment>;
  registered: () => boolean;
  orderId: string;
  subscribe: (listener: (orderId: string) => void) => () => void;
  onPayment: (payment: DoorstepPayment) => void;
  onError: (error: unknown) => void;
  schedule?: (callback: () => void, ms: number) => () => void;
}): () => void {
  let stopped = false;
  let cancelTimer: (() => void) | undefined;
  const schedule =
    options.schedule ??
    ((callback, ms) => {
      const timer = setTimeout(callback, ms);
      return () => clearTimeout(timer);
    });

  async function pull(): Promise<void> {
    cancelTimer?.();
    cancelTimer = undefined;
    try {
      const payment = await options.collect();
      if (stopped) return;
      options.onPayment(payment);
      const wait = collectionWait(options.registered(), payment.status);
      if (wait == null) return;
      cancelTimer = schedule(() => {
        void pull();
      }, wait);
    } catch (error) {
      if (!stopped) options.onError(error);
    }
  }

  void pull();
  const stopListen = options.subscribe((id) => {
    if (id === options.orderId) void pull();
  });
  return () => {
    stopped = true;
    cancelTimer?.();
    stopListen();
  };
}
