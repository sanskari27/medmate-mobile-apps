import type { CustomerOrder } from '../types/order-detail';
import { classifyConfirmResult, type ConfirmAttempt } from './payment-flow';

export type ConfirmRound =
  | { ok: true; order: CustomerOrder }
  | { ok: false; error: string };

export type ConfirmOutcome = {
  kind: ConfirmAttempt;
  order: CustomerOrder | null;
  error: string | null;
};

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Polls the server confirm endpoint until settled, failed, or tries are exhausted. */
export async function pollPaymentConfirm(
  attempt: () => Promise<ConfirmRound>,
  options: { tries?: number; delayMs?: number; wait?: (ms: number) => Promise<void> } = {},
): Promise<ConfirmOutcome> {
  const tries = options.tries ?? 4;
  const delayMs = options.delayMs ?? 1500;
  const wait = options.wait ?? delay;

  for (let index = 0; index < tries; index += 1) {
    const round = await attempt();
    if (!round.ok) {
      return { kind: 'error', order: null, error: round.error };
    }
    const kind = classifyConfirmResult(round.order, null);
    if (kind !== 'pending') {
      return { kind, order: round.order, error: null };
    }
    if (index < tries - 1) {
      await wait(delayMs);
    }
  }
  return { kind: 'failed', order: null, error: null };
}
