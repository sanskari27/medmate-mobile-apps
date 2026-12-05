export type PushData = Record<string, string>;

export type RiderPushTarget = 'orders' | 'verification';

export function riderPushTarget(data: PushData | undefined): RiderPushTarget | null {
  if (data?.type === 'order' || data?.type === 'order_available') return 'orders';
  if (data?.type === 'rider_verification') return 'verification';
  return null;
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

export function resetOrderRefresh(): void {
  generation = 0;
  refreshers.clear();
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
