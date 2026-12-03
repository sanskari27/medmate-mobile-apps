import { riderLogin } from '../../../app/configuration/account';
import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { parseOtpMode, parseSession } from '../schemas/session.schema';
import type { OtpMode, Session } from '../types/auth';

export type AuthApi = {
  sendOtp: (phone: string) => Promise<OtpMode>;
  verifyOtp: (phone: string, code: string) => Promise<Session>;
  refresh: (refreshToken: string) => Promise<Session>;
};

export function createAuthApi(baseUrl: string, fetchImpl?: typeof fetch): AuthApi {
  const post = (path: string, body: unknown) =>
    requestJson(baseUrl, { path, body, requestId: createRequestId() }, fetchImpl);

  return {
    async sendOtp(phone) {
      return parseOtpMode(await post('/auth/otp/send', { phone, ...riderLogin }));
    },
    async verifyOtp(phone, code) {
      return parseSession(await post('/auth/otp/verify', { phone, ...riderLogin, code }));
    },
    async refresh(refreshToken) {
      return parseSession(await post('/auth/refresh', { refreshToken }));
    },
  };
}
