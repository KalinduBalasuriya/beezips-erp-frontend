import type { Metadata } from "next";
import RequirePermission from "../../../../components/auth/RequirePermission";
import ProfitLossPage from "../../../../components/finance/ProfitLossPage";

export const metadata: Metadata = { title: "Beezips | Profit & Loss" };

export default function Page() {
  return (
    <RequirePermission permission="canViewCosts">
      <ProfitLossPage />
    </RequirePermission>
  );
}
