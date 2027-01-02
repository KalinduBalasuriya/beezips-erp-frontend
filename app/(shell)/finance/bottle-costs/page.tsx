import type { Metadata } from "next";
import RequirePermission from "../../../../components/auth/RequirePermission";
import BottleCostsPage from "../../../../components/finance/BottleCostsPage";

export const metadata: Metadata = { title: "Beezips | Bottle costs" };

export default function Page() {
  return (
    <RequirePermission permission="canViewCosts">
      <BottleCostsPage />
    </RequirePermission>
  );
}
