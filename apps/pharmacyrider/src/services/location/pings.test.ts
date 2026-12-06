import { ApiError } from '../api/problem';
import { interruptibleSleep, runLocationPings, type PingSignal } from './pings';
import type { RiderLocationBody } from './rider-fix';

const fix: RiderLocationBody = { latitude: 12.9, longitude: 77.6 };

describe('runLocationPings', () => {
  it('posts immediately, waits for the server interval, and stops when the rider is offline', async () => {
    const signal: PingSignal = { aborted: false };
    const posted: RiderLocationBody[] = [];
    const waits: number[] = [];
    let calls = 0;
    const offline = jest.fn();
    await runLocationPings({
      signal,
      read: async () => fix,
      post: async (body) => {
        posted.push(body);
        calls += 1;
        if (calls === 1) return 10;
        throw new ApiError(409, 'Conflict', 'Go online before sending a location');
      },
      sleep: async (seconds) => {
        waits.push(seconds);
      },
      onOffline: offline,
    });
    expect(posted).toEqual([fix, fix]);
    expect(waits).toEqual([10]);
    expect(offline).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous pace when a ping is too soon', async () => {
    const signal: PingSignal = { aborted: false };
    let calls = 0;
    await runLocationPings({
      signal,
      read: async () => fix,
      post: async () => {
        calls += 1;
        if (calls === 1)
          throw new ApiError(429, 'Too many requests', 'Location was sent too recently');
        signal.aborted = true;
        return 10;
      },
      sleep: async () => undefined,
      onOffline: () => undefined,
    });
    expect(calls).toBe(2);
  });

  it('retries a dropped reading, a network error, and a too-small interval', async () => {
    const signal: PingSignal = { aborted: false };
    const waits: number[] = [];
    let reads = 0;
    let posts = 0;
    await runLocationPings({
      signal,
      read: async () => {
        reads += 1;
        return reads === 1 ? null : fix;
      },
      post: async () => {
        posts += 1;
        if (posts === 1) throw new Error('offline');
        if (posts === 2) return 0;
        signal.aborted = true;
        return 4;
      },
      sleep: async (seconds) => {
        waits.push(seconds);
      },
      onOffline: () => undefined,
    });
    expect(waits).toEqual([10, 10, 10]);
  });

  it('stops when the screen closes during a read or an offline response', async () => {
    const early: PingSignal = { aborted: false };
    const skipped = jest.fn();
    await runLocationPings({
      signal: early,
      read: async () => {
        early.aborted = true;
        return fix;
      },
      post: async () => 10,
      sleep: async () => undefined,
      onOffline: skipped,
    });
    expect(skipped).not.toHaveBeenCalled();

    const during: PingSignal = { aborted: false };
    await runLocationPings({
      signal: during,
      read: async () => fix,
      post: async () => {
        during.aborted = true;
        throw new ApiError(409, 'Conflict', 'offline');
      },
      sleep: async () => undefined,
      onOffline: skipped,
    });
    expect(skipped).not.toHaveBeenCalled();

    await runLocationPings({
      signal: { aborted: true },
      read: async () => fix,
      post: async () => 10,
      sleep: async () => undefined,
      onOffline: skipped,
    });
  });

  it('wakes when the interval elapses or the loop is stopped', async () => {
    jest.useFakeTimers();
    const running: PingSignal = { aborted: false };
    const done = interruptibleSleep(1, running);
    jest.advanceTimersByTime(1000);
    await done;
    const stopped: PingSignal = { aborted: false };
    const pending = interruptibleSleep(Number.NaN, stopped);
    stopped.aborted = true;
    jest.advanceTimersByTime(200);
    await pending;
    jest.useRealTimers();
  });
});
