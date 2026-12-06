import type { Session } from '../../features/auth/types/auth';
import { ApiError } from './problem';

const rejectedSession = 'Session was not accepted';

type Refresh = (refreshToken: string) => Promise<Session>;

let current: Session | null = null;
let replacedAccess: string | null = null;
let flight: Promise<Session> | null = null;
let refreshWith: Refresh | null = null;
let accept: ((session: Session | null) => void) | null = null;

export function installRefresh(refresh: Refresh | null): void {
  refreshWith = refresh;
}

export function setSessionAcceptor(next: ((session: Session | null) => void) | null): void {
  accept = next;
}

/** Redux publishes the signed-in session. A publish of a token we already rotated away is ignored. */
export function publishSession(session: Session | null): void {
  if (!session) {
    replacedAccess = null;
    current = null;
    return;
  }
  if (replacedAccess && session.accessToken === replacedAccess) return;
  if (current?.accessToken === session.accessToken) replacedAccess = null;
  current = session;
}

export function noteRenewed(session: Session): void {
  if (
    current?.accessToken === session.accessToken &&
    current.refreshToken === session.refreshToken
  ) {
    return;
  }
  replacedAccess = current?.accessToken ?? null;
  current = session;
}

export function noteCleared(): void {
  replacedAccess = null;
  current = null;
}

export function presentedAccessToken(token: string | undefined): string | undefined {
  if (!token || !current) return token;
  if (token !== current.accessToken) return current.accessToken;
  return token;
}

export function singleFlightRefresh(refreshToken: string, refresh: Refresh): Promise<Session> {
  if (flight) return flight;
  const pending = refresh(refreshToken).finally(() => {
    if (flight === pending) flight = null;
  });
  flight = pending;
  return pending;
}

export async function renewAccessToken(): Promise<string | null> {
  if (!refreshWith || !current) return null;
  try {
    const session = await singleFlightRefresh(current.refreshToken, refreshWith);
    noteRenewed(session);
    accept?.(session);
    return session.accessToken;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      noteCleared();
      accept?.(null);
    }
    return null;
  }
}

export async function renewedToken(
  presented: string | undefined,
  error: unknown,
): Promise<string | null> {
  if (!presented || !(error instanceof ApiError) || error.status !== 401) return null;
  if (error.detail !== rejectedSession) return null;
  return renewAccessToken();
}

export function resetSessionBridge(): void {
  current = null;
  replacedAccess = null;
  flight = null;
  refreshWith = null;
  accept = null;
}
