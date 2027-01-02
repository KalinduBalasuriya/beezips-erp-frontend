"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ROUTES, loginRoute } from "../../lib/routes";
import { baseApi } from "../../store/api/baseApi";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { selectAuthStatus, selectLoggedOut } from "../../store/slices/authSlice";
import FullPageLoader from "./FullPageLoader";
import ServerUnreachable from "./ServerUnreachable";

/**
 * Shows its children only to a signed-in user; sends anyone else to the login
 * page and back here afterwards. This also covers a session that ends while a
 * page is open.
 *
 * It decides what to show, nothing more: the API is what protects the data.
 */
export default function AuthGuard({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectAuthStatus);
  const loggedOut = useAppSelector(selectLoggedOut);
  const dispatch = useAppDispatch();
  const router = useRouter();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    /* whoever logs in next must not see what this user had loaded */
    dispatch(baseApi.util.resetApiState());
    /* after logging out, the next person starts fresh rather than on the page
       the last one left */
    router.replace(
      loggedOut ? ROUTES.login : loginRoute(window.location.pathname + window.location.search),
    );
  }, [status, loggedOut, dispatch, router]);

  if (status === "unreachable") return <ServerUnreachable />;
  return status === "authenticated" ? children : <FullPageLoader />;
}
