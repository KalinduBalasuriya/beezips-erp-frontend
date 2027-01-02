import type { Metadata } from "next";
import RequirePermission from "../../../components/auth/RequirePermission";
import UsersPage from "../../../components/users/UsersPage";

export const metadata: Metadata = { title: "Beezips | Users" };

export default function Page() {
  return (
    <RequirePermission permission="canManageUsers">
      <UsersPage />
    </RequirePermission>
  );
}
