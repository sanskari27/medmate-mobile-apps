import { requestForm, requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseProfile } from '../schemas/profile.schema';
import type { ProfileSave, RiderProfile, SelfieFile } from '../types/profile';

export type ProfileApi = {
  read: (token: string) => Promise<RiderProfile>;
  save: (token: string, body: ProfileSave) => Promise<RiderProfile>;
};

export function createProfileApi(baseUrl: string, fetchImpl?: typeof fetch): ProfileApi {
  return {
    async read(token) {
      return parseProfile(
        await requestJson(
          baseUrl,
          { path: '/api/v1/rider/profile', method: 'GET', token, requestId: createRequestId() },
          fetchImpl,
        ),
      );
    },
    async save(token, body) {
      return parseProfile(
        await requestForm(
          baseUrl,
          { path: '/api/v1/rider/profile', body: formBody(body), token, requestId: createRequestId() },
          fetchImpl,
        ),
      );
    },
  };
}

function formBody(body: ProfileSave): FormData {
  const form = new FormData();
  append(form, 'name', body.name);
  append(form, 'dateOfBirth', body.dateOfBirth);
  append(form, 'emergencyPhone', body.emergencyPhone);
  append(form, 'referralCode', body.referralCode);
  append(form, 'aadhaarNumber', body.aadhaarNumber);
  append(form, 'panNumber', body.panNumber);
  append(form, 'policeConsent', flag(body.policeConsent));
  append(form, 'payoutKind', body.payoutKind);
  append(form, 'accountHolder', body.accountHolder);
  append(form, 'accountNumber', body.accountNumber);
  append(form, 'ifsc', body.ifsc);
  append(form, 'upiId', body.upiId);
  append(form, 'payoutAccepted', flag(body.payoutAccepted));
  if (body.selfie) appendSelfie(form, body.selfie, body.latitude, body.longitude);
  return form;
}

function append(form: FormData, key: string, value: string | undefined) {
  if (value !== undefined) form.append(key, value);
}

function flag(value: boolean | undefined): string | undefined {
  if (value === undefined) return undefined;
  return value ? 'true' : 'false';
}

function appendSelfie(form: FormData, selfie: SelfieFile, latitude: number | undefined, longitude: number | undefined) {
  form.append('photos', { uri: selfie.uri, name: selfie.name, type: selfie.type } as unknown as Blob);
  form.append('photoLatitudes', String(latitude ?? 0));
  form.append('photoLongitudes', String(longitude ?? 0));
}
