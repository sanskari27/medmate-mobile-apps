import { isRecord } from '../../../utils/record';
import type { CartSnapshot } from '../types/cart';

const rejected = 'Cart could not be read';

export function parseCart(payload: unknown): CartSnapshot {
  if (!isRecord(payload) || !Array.isArray(payload.lines) || !('coupon' in payload)) {
    throw new Error(rejected);
  }
  const coupon = readCoupon(payload.coupon);
  return {
    lineCount: payload.lines.length,
    couponCode: coupon.code,
    couponProblem: coupon.problem,
  };
}

function readCoupon(value: unknown): { code: string | null; problem: string | null } {
  if (value === null) return { code: null, problem: null };
  if (!isRecord(value)) throw new Error(rejected);
  return { code: readCode(value.code), problem: readProblem(value.problem) };
}

function readCode(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) throw new Error(rejected);
  return value.trim();
}

function readProblem(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || value.trim().length === 0) throw new Error(rejected);
  return value.trim();
}
