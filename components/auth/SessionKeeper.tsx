"use client";

import { useEffect } from "react";
import { onRefreshTokenRemoved } from "../../lib/auth/tokenStorage";
import { refreshSession } from "../../store/api/baseQuery";
import { useAppDispatch, useAppSelector, useAppStore } from "../../store/hooks";
import { clearSession, selectAccessTokenExpiresAt } from "../../store/slices/authSlice";

const REFRESH_BEFORE_MS = 60_000;
/** the longest delay setTimeout can hold; anything above fires at once */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/**
 * Keeps a running session in step: renews the access token shortly before it
 * expires, and logs this tab out when another one does. Renders nothing.
 */
export default function SessionKeeper() {
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const expiresAt = useAppSelector(selectAccessTokenExpiresAt);

  /* a refresh brings a new expiry, which reschedules this; logging out removes
     it, which stops it */
  useEffect(() => {
    if (!expiresAt) return;
    const dueAt = Date.parse(expiresAt) - REFRESH_BEFORE_MS;
    const delay = dueAt - Date.now();
    /* a token that is due the moment it arrives means this device's clock is
       wrong, and refreshing would repeat forever. The 401 retry covers it. */
    if (!(delay > 0)) return;

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refreshSession(store);
    };
    const timer = setTimeout(refreshIfVisible, Math.min(delay, MAX_TIMEOUT_MS));
    /* a tab that was hidden when it came due catches up once it is shown */
    const onVisibilityChange = () => {
      if (Date.now() >= dueAt) refreshIfVisible();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [expiresAt, store]);

  /* AuthGuard goes to the login page once the session is cleared */
  useEffect(
    () => onRefreshTokenRemoved(() => dispatch(clearSession({ byUser: true }))),
    [dispatch],
  );

  return null;
}
