import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseInterest, parsePrivacy, parseProfile } from '../schemas/profile.schema';
import type {
  CustomerProfile,
  PartnerInterest,
  PrivacySettings,
  ProfileInput,
} from '../types/profile';

export type ProfileApi = {
  read: (token: string) => Promise<CustomerProfile>;
  save: (token: string, input: ProfileInput) => Promise<CustomerProfile>;
  remove: (token: string) => Promise<void>;
  registerInterest: (token: string, interest: PartnerInterest) => Promise<string>;
  readPrivacy: (token: string) => Promise<PrivacySettings>;
  savePrivacy: (token: string, settings: PrivacySettings) => Promise<PrivacySettings>;
};

export function createProfileApi(baseUrl: string, fetchImpl?: typeof fetch): ProfileApi {
  const send = (
    path: string,
    token: string,
    method: 'GET' | 'PUT' | 'POST' | 'DELETE',
    body?: unknown,
  ) => requestJson(baseUrl, { method, path, token, body, requestId: createRequestId() }, fetchImpl);

  return {
    async read(token) {
      return parseProfile(await send('/api/v1/customer/profile', token, 'GET'));
    },
    async save(token, input) {
      return parseProfile(await send('/api/v1/customer/profile', token, 'PUT', input));
    },
    async remove(token) {
      await send('/api/v1/customer/profile', token, 'DELETE');
    },
    async registerInterest(token, interest) {
      return parseInterest(
        await send('/api/v1/customer/partner-interest', token, 'POST', interest),
      );
    },
    async readPrivacy(token) {
      return parsePrivacy(await send('/api/v1/customer/privacy', token, 'GET'));
    },
    async savePrivacy(token, settings) {
      return parsePrivacy(await send('/api/v1/customer/privacy', token, 'PUT', settings));
    },
  };
}
