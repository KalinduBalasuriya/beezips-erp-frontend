/**
 * The only place that reads or writes the refresh token in localStorage.
 *
 * The access token is deliberately not kept here: it lives in the Redux auth
 * slice, in memory only.
 */

const TOKEN_KEY = "beezips.refreshToken";
const EXPIRES_AT_KEY = "beezips.refreshTokenExpiresAt";

/* Storage can be unavailable: there is none on the server, and browsers throw
   when it is blocked or full. Without it the session simply does not survive a
   reload, so these fall back quietly instead of breaking the caller. */
function read(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  return read(TOKEN_KEY);
}

/** ISO date-time, as the API sent it. */
export function getRefreshTokenExpiresAt(): string | null {
  return read(EXPIRES_AT_KEY);
}

export function saveRefreshToken(token: string, expiresAt: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(EXPIRES_AT_KEY, expiresAt);
  } catch {
    /* never leave an old or half-written token behind */
    clearRefreshToken();
  }
}

export function clearRefreshToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(EXPIRES_AT_KEY);
  } catch {
    /* storage is blocked, so nothing was stored */
  }
}

/** Calls `onRemoved` when another tab removes the token, i.e. logs out. The
 *  browser does not report this tab's own changes. Returns the unsubscribe. */
export function onRefreshTokenRemoved(onRemoved: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    /* a null key means the whole storage was cleared */
    const removed = e.key === null || (e.key === TOKEN_KEY && e.newValue === null);
    if (e.storageArea === window.localStorage && removed) onRemoved();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
