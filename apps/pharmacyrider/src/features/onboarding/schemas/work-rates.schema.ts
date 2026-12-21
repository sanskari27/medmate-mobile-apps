import { ApiError } from '../../../services/api/problem';
import { isRecord } from '../../../utils/record';
import type { WorkRates } from '../types/work';

const maxRupees = 100_000;

export function parseWorkRates(value: unknown): WorkRates {
  if (!isRecord(value)) rejected();
  return {
    perOrderRupees: amount(value.perOrderRupees),
    perKmRupees: amount(value.perKmRupees),
    dailyBonusRupees: firstBonus(value.dailyBonuses) ?? amount(value.dailyBonusRupees),
  };
}

function firstBonus(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value)) rejected();
  const first = value[0];
  if (first === undefined) return null;
  if (!isRecord(first)) rejected();
  return amount(first.bonusRupees);
}

function amount(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > maxRupees) rejected();
    return parsed;
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > maxRupees) {
    rejected();
  }
  return value;
}

function rejected(): never {
  throw new ApiError(500, 'Unexpected response', 'Work rates were not accepted');
}
