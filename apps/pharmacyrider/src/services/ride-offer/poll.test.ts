import { ApiError } from '../api/problem';
import type { RideOfferPoll } from './api';
import { runRideOfferPoll, type RideOfferSignal } from './poll';

const offer: RideOfferPoll = {
  pollAfterSeconds: 10,
  offer: {
    orderId: 'order-1',
    earnRupees: 35,
    distanceMeters: 420,
    durationSeconds: 900,
    tripMeters: 3700,
    tripDurationSeconds: 900,
    pickupCount: 1,
    pharmacyName: 'CityCare Chemists',
    pharmacyArea: 'Bengaluru',
    dropArea: 'HSR Sector 4',
    requiresPrescription: false,
    expiresAt: '2026-03-01T12:00:45Z',
    pharmacyLatitude: 12.97,
    pharmacyLongitude: 77.62,
    dropLatitude: null,
    dropLongitude: null,
    cashOnDelivery: false,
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
