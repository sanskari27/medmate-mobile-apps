import { ApiError } from '../api/problem';
import type { RideOfferPoll } from './api';
import { runRideOfferPoll, type RideOfferSignal } from './poll';

const offer: RideOfferPoll = {
  pollAfterSeconds: 10,
  offer: {
    orderId: 'order-1',
    distanceMeters: 420,
    durationSeconds: 900,
    expiresAt: '2026-03-01T12:00:45Z',
  },
};

describe('runRideOfferPoll', () => {
  it('publishes each offer and waits for the server interval', async () => {
    const signal: RideOfferSignal = { aborted: false };
    const seen: Array<string | null> = [];
    const waits: number[] = [];
    let calls = 0;
    await runRideOfferPoll({
      signal,
      poll: async () => {
        calls += 1;
        if (calls === 1) return offer;
        return { pollAfterSeconds: 10, offer: null };
      },
      sleep: async (seconds) => {
        waits.push(seconds);
        if (waits.length === 2) signal.aborted = true;
      },
      onOffer: (next) => {
        seen.push(next?.orderId ?? null);
      },
    });
    expect(seen).toEqual(['order-1', null]);
    expect(waits).toEqual([10, 10]);
  });

  it('keeps polling after a network error and a too-small interval', async () => {
    const signal: RideOfferSignal = { aborted: false };
    const waits: number[] = [];
    let calls = 0;
    await runRideOfferPoll({
      signal,
      poll: async () => {
        calls += 1;
        if (calls === 1) throw new ApiError(0, 'Network', 'offline');
        if (calls === 2) return { pollAfterSeconds: 0, offer: null };
        signal.aborted = true;
        return { pollAfterSeconds: 4, offer: null };
      },
      sleep: async (seconds) => {
        waits.push(seconds);
      },
      onOffer: () => undefined,
    });
    expect(waits).toEqual([10, 10]);
  });
});
