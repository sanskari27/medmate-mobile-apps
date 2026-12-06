import type { RideOffer, RideOfferPoll } from './api';

const fallbackPollSeconds = 10;

export type RideOfferSignal = { aborted: boolean };

export async function runRideOfferPoll(input: {
  signal: RideOfferSignal;
  poll: () => Promise<RideOfferPoll>;
  sleep: (seconds: number) => Promise<void>;
  onOffer: (offer: RideOffer | null) => void;
}): Promise<void> {
  while (!input.signal.aborted) {
    let wait = fallbackPollSeconds;
    try {
      const result = await input.poll();
      if (input.signal.aborted) return;
      wait = pace(result.pollAfterSeconds);
      input.onOffer(result.offer);
    } catch {
      if (input.signal.aborted) return;
      wait = fallbackPollSeconds;
    }
    if (input.signal.aborted) return;
    await input.sleep(wait);
  }
}

function pace(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 1) return fallbackPollSeconds;
  return seconds;
}
