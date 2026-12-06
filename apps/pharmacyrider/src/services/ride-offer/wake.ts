import { AppState } from 'react-native';

let generation = 0;
const listeners = new Set<() => void>();

export function offerWakeGeneration(): number {
  return generation;
}

export function publishOfferWake(): void {
  generation += 1;
  for (const listener of listeners) listener();
}

export function subscribeOfferWake(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetOfferWake(): void {
  generation = 0;
  listeners.clear();
}

/** Polls once for a wake that arrived before this subscribed, and again when the app is opened. */
export function watchRideOffers(poll: () => void): () => void {
  let seen = 0;
  const stop = subscribeOfferWake(() => {
    seen = offerWakeGeneration();
    poll();
  });
  const pending = offerWakeGeneration();
  if (pending > seen) {
    seen = pending;
    poll();
  }
  const app = AppState.addEventListener('change', (state) => {
    if (state === 'active') poll();
  });
  return () => {
    stop();
    app.remove();
  };
}
