import { configuredApiBaseUrl } from '../../config/env';
import { ApiError } from '../api/problem';
import { readRiderFix } from './current-pin';
import { createLocationApi } from './location.api';

/** One fix before the rider opens the delivery list. A refusal waits for the next duty ping. */
export async function shareRiderFix(token: string): Promise<void> {
  if (!token) return;
  const body = await readRiderFix();
  if (!body) return;
  try {
    await createLocationApi(configuredApiBaseUrl()).post(token, body);
  } catch (error) {
    if (error instanceof ApiError) return;
  }
}
