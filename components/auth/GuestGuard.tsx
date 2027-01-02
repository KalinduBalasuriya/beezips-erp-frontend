"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "../../store/hooks";
import { selectAuthStatus } from "../../store/slices/authSlice";
import FullPageLoader from "./FullPageLoader";
import ServerUnreachable from "./ServerUnreachable";

interface GuestGuardProps {
  /** where a signed-in user belongs; already checked to be a path in this app */
  redirectTo: string;
  children: ReactNode;
}

/** Shows its children only to a signed-out user. Logging in flips the status,
 *  so this is also what takes the user onwards after the login form. */
export default function GuestGuard({ redirectTo, children }: GuestGuardProps) {
  const status = useAppSelector(selectAuthStatus);
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(redirectTo);
  }, [status, redirectTo, router]);

  if (status === "unreachable") return <ServerUnreachable />;
  return status === "unauthenticated" ? children : <FullPageLoader />;
}
