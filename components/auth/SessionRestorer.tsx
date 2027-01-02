"use client";

import { useEffect, useRef } from "react";
import { getRefreshToken } from "../../lib/auth/tokenStorage";
import { useAppDispatch } from "../../store/hooks";
import { clearSession } from "../../store/slices/authSlice";
import { restoreSession } from "../../store/thunks/authThunks";

/** Resumes the saved session once, when the app first loads. Renders nothing. */
export default function SessionRestorer() {
  const dispatch = useAppDispatch();
  /* React runs effects twice in development */
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    dispatch(restoreSession());
  }, [dispatch]);

  /* Back can bring a whole page back exactly as it was left, memory included,
     even after logging out on a later one; the saved token tells */
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted && !getRefreshToken()) dispatch(clearSession({ byUser: true }));
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [dispatch]);

  return null;
}
