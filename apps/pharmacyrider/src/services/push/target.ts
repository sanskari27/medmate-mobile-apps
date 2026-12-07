export type PushData = Record<string, string>;

export type RiderPushTarget = 'orders' | 'verification';

export function riderPushTarget(data: PushData | undefined): RiderPushTarget | null {
  if (data?.type === 'order' || data?.type === 'order_available') return 'orders';
  if (data?.type === 'payment_collected') return 'orders';
  if (data?.type === 'rider_verification') return 'verification';
  return null;
}

const paymentListeners = new Set<(orderId: string) => void>();

export function subscribePaymentCollected(listener: (orderId: string) => void): () => void {
  paymentListeners.add(listener);
  return () => {
    paymentListeners.delete(listener);
  };
}

export function publishPaymentCollected(orderId: string): void {
  for (const listener of paymentListeners) listener(orderId);
}

export function pushPlatform(os: string): 'IOS' | 'ANDROID' {
  return os === 'ios' ? 'IOS' : 'ANDROID';
}

const refreshers = new Set<() => void>();
let generation = 0;

export function orderRefreshGeneration(): number {
  return generation;
}

export function subscribeOrderRefresh(listener: () => void): () => void {
  refreshers.add(listener);
  return () => {
    refreshers.delete(listener);
  };
}

export function publishOrderRefresh(): void {
  generation += 1;
  for (const listener of refreshers) listener();
}

export type OfferHint = {
  distanceMeters: number | null;
  durationSeconds: number | null;
};

let hint: OfferHint | null = null;
const hintListeners = new Set<() => void>();

export function currentOfferHint(): OfferHint | null {
  return hint;
}

export function publishOfferHint(data: PushData): void {
  hint = {
    distanceMeters: readCount(data.distanceMeters),
    durationSeconds: readCount(data.durationSeconds),
  };
  for (const listener of hintListeners) listener();
}

export function subscribeOfferHint(listener: () => void): () => void {
  hintListeners.add(listener);
  return () => {
    hintListeners.delete(listener);
  };
}

function readCount(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export function resetOrderRefresh(): void {
  generation = 0;
  refreshers.clear();
  hint = null;
  hintListeners.clear();
  paymentListeners.clear();
}

const reloaders = new Set<() => void>();

export function subscribeProfileReload(listener: () => void): () => void {
  reloaders.add(listener);
  return () => {
    reloaders.delete(listener);
  };
}

export function publishProfileReload(): void {
  for (const listener of reloaders) listener();
}
