import { ApiError } from '../../../services/api/problem';
import { isRecord } from '../../../utils/record';
import type { WorkRates } from '../types/work';

const maxRupees = 100_000;

export function parseWorkRates(value: unknown): WorkRates {
  if (!isRecord(value)) rejected();
  return {
    perOrderRupees: amount(value.perOrderRupees),
    perKmRupees: amount(value.perKmRupees),
    dailyBonusRupees: amount(value.dailyBonusRupees),
  };
}

function amount(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > maxRupees) {
    rejected();
  }
  return value;
}

function rejected(): never {
  throw new ApiError(500, 'Unexpected response', 'Work rates were not accepted');
}
