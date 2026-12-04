import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseWorkRates } from '../schemas/work-rates.schema';
import type { WorkRates } from '../types/work';

export type WorkRatesApi = {
  read: (token: string) => Promise<WorkRates>;
};

export function createWorkRatesApi(baseUrl: string, fetchImpl?: typeof fetch): WorkRatesApi {
  return {
    async read(token) {
      return parseWorkRates(
        await requestJson(
          baseUrl,
          {
            path: '/api/v1/rider/work-rates',
            method: 'GET',
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
  };
}
