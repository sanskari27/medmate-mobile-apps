import { sessionFixture } from '../../../test/session-fixture';
import { ApiError } from './problem';
import {
  noteRenewed,
  presentedAccessToken,
  publishSession,
  renewAccessToken,
  renewedToken,
  resetSessionBridge,
  singleFlightRefresh,
} from './session-bridge';

const rejected = new ApiError(401, 'Unauthorized', 'Session was not accepted');

describe('session bridge', () => {
  afterEach(() => {
    resetSessionBridge();
  });

  it('keeps a rotated access token when an older session is published', () => {
    publishSession(sessionFixture('old'));
    const rotated = sessionFixture('new');
    rotated.refreshToken = 'refresh-2';
    noteRenewed(rotated);
    publishSession(sessionFixture('old'));
    expect(presentedAccessToken('old')).toBe('new');
    publishSession(rotated);
    expect(presentedAccessToken('old')).toBe('new');
  });

  it('refreshes one rejected access token once for overlapping callers', async () => {
    publishSession(sessionFixture('old'));
    const rotated = sessionFixture('new');
    rotated.refreshToken = 'refresh-2';
    let started = 0;
    const refresh = jest.fn(
      () =>
        new Promise<ReturnType<typeof sessionFixture>>((resolve) => {
          started += 1;
          resolve(rotated);
        }),
    );
    const first = singleFlightRefresh('refresh', refresh);
    const second = singleFlightRefresh('refresh', refresh);
    await expect(Promise.all([first, second])).resolves.toEqual([rotated, rotated]);
    expect(started).toBe(1);

    await expect(renewedToken(undefined, rejected)).resolves.toBeNull();
    await expect(
      renewedToken('old', new ApiError(401, 'Unauthorized', 'Code was not accepted')),
    ).resolves.toBeNull();
    await expect(renewedToken('old', new Error('offline'))).resolves.toBeNull();
  });

  it('does not rotate when no refresh is installed', async () => {
    publishSession(sessionFixture());
    await expect(renewAccessToken()).resolves.toBeNull();
    await expect(renewedToken('access', rejected)).resolves.toBeNull();
  });
});
