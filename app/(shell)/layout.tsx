import type { ReactNode } from "react";
import AuthGuard from "../../components/auth/AuthGuard";
import AppShell from "../../components/layout/AppShell";

/**
 * Layout for every signed-in page. Because it sits above all of them, the
 * sidebar and topbar persist across navigations instead of remounting, and the
 * guard covers every page added to this group.
 */
export default function ShellLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
