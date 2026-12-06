import type { RideOffer } from './api';

let offer: RideOffer | null = null;
const passed = new Set<string>();
const listeners = new Set<() => void>();

export function currentRideOffer(): RideOffer | null {
  return offer;
}

export function publishRideOffer(next: RideOffer | null): void {
  if (next && passed.has(next.orderId)) {
    if (offer?.orderId === next.orderId) {
      offer = null;
      emit();
    }
    return;
  }
  offer = next;
  emit();
}

/** The rider already answered this order. Later polls must not show it again. */
export function passRideOffer(orderId: string): void {
  passed.add(orderId);
  if (offer?.orderId === orderId) {
    offer = null;
    emit();
  }
}

export function subscribeRideOffer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetRideOffers(): void {
  offer = null;
  passed.clear();
  listeners.clear();
}

function emit(): void {
  for (const listener of listeners) listener();
}
