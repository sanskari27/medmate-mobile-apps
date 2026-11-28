/** Refresh this long before the access token expires. */
export const ACCESS_REFRESH_LEAD_MS = 60_000;

/** Floor so a zero lifetime cannot schedule a tight loop. */
export const ACCESS_REFRESH_MIN_MS = 1_000;

/** Try again when a refresh does not reach the server. */
export const ACCESS_REFRESH_RETRY_MS = 30_000;

/** Milliseconds to wait before refreshing a session that lives `expiresInSeconds`. */
export function refreshDelayMs(expiresInSeconds: number): number {
  const lifetimeMs = Math.max(0, expiresInSeconds) * 1000;
  const leadMs = Math.min(ACCESS_REFRESH_LEAD_MS, Math.floor(lifetimeMs / 5));
  return Math.max(ACCESS_REFRESH_MIN_MS, lifetimeMs - leadMs);
}
