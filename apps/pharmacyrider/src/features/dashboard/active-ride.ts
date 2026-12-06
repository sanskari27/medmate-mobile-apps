const listeners = new Set<() => void>();

export function subscribeActiveRide(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishActiveRide(): void {
  for (const listener of listeners) listener();
}
