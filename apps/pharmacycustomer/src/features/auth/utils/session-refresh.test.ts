import { refreshDelayMs } from './session-refresh';

describe('refreshDelayMs', () => {
  it('refreshes one minute before a long-lived access token expires', () => {
    expect(refreshDelayMs(900)).toBe(840_000);
  });

  it('refreshes in the last fifth when the access token is short', () => {
    expect(refreshDelayMs(10)).toBe(8_000);
  });

  it('waits at least a second for a missing or tiny lifetime', () => {
    expect(refreshDelayMs(0)).toBe(1_000);
    expect(refreshDelayMs(-5)).toBe(1_000);
    expect(refreshDelayMs(1)).toBe(1_000);
  });
});
