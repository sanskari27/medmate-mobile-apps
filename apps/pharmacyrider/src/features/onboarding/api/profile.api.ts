import { requestForm, requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseProfile } from '../schemas/profile.schema';
import type { GeoPhoto, ProfileSave, RiderProfile, SelfieFile } from '../types/profile';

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
          {
            path: '/api/v1/rider/profile',
            body: formBody(body),
            token,
            requestId: createRequestId(),
          },
          fetchImpl,
        ),
      );
    },
  };
}

function formBody(body: ProfileSave): FormData {
  const form = new FormData();
  append(form, 'partnerType', body.partnerType);
  append(form, 'name', body.name);
  append(form, 'email', body.email);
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
  appendFile(form, 'aadhaarDocument', body.aadhaarDocument);
  appendFile(form, 'panDocument', body.panDocument);
  appendFile(form, 'drivingLicenceDocument', body.drivingLicenceDocument);
  appendFile(form, 'registrationCertificateDocument', body.rcDocument);
  appendFile(form, 'insuranceDocument', body.insuranceDocument);
  for (const photo of body.photos ?? []) appendPhoto(form, photo);
  return form;
}

function append(form: FormData, key: string, value: string | undefined) {
  if (value !== undefined) form.append(key, value);
}

function flag(value: boolean | undefined): string | undefined {
  if (value === undefined) return undefined;
  return value ? 'true' : 'false';
}

function appendFile(form: FormData, key: string, file: SelfieFile | undefined) {
  if (!file) return;
  form.append(key, { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
}

function appendPhoto(form: FormData, photo: GeoPhoto) {
  appendFile(form, 'photos', photo.file);
  form.append('photoLatitudes', String(photo.latitude));
  form.append('photoLongitudes', String(photo.longitude));
}
