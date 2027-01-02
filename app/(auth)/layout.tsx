import type { ReactNode } from "react";
import AuthShell from "../../components/auth/AuthShell";

/**
 * Layout for the signed-out pages (login, and whatever joins it later). It
 * sits beside `(shell)` so none of them render the sidebar or topbar.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
