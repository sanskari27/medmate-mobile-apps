import { ApiError } from '../api/problem';
import type { RiderLocationBody } from './rider-fix';

export type PingSignal = { aborted: boolean };

const fallbackPingSeconds = 10;

export async function runLocationPings(input: {
  signal: PingSignal;
  read: () => Promise<RiderLocationBody | null>;
  post: (body: RiderLocationBody) => Promise<number>;
  sleep: (seconds: number) => Promise<void>;
  onOffline: () => void;
}): Promise<void> {
  while (!input.signal.aborted) {
    let wait = fallbackPingSeconds;
    try {
      const body = await input.read();
      if (input.signal.aborted) return;
      if (body) wait = pace(await input.post(body));
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        if (!input.signal.aborted) input.onOffline();
        return;
      }
      wait = fallbackPingSeconds;
    }
    if (input.signal.aborted) return;
    await input.sleep(wait);
  }
}

export function interruptibleSleep(seconds: number, signal: PingSignal): Promise<void> {
  const wait = pace(seconds) * 1000;
  const started = Date.now();
  return new Promise((resolve) => {
    const timer = setInterval(() => {
      if (signal.aborted || Date.now() - started >= wait) {
        clearInterval(timer);
        resolve();
      }
    }, 200);
  });
}

function pace(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 1) return fallbackPingSeconds;
  return seconds;
}
