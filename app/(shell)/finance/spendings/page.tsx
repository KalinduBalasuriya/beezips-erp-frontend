import type { Metadata } from "next";
import RequirePermission from "../../../../components/auth/RequirePermission";
import SpendingPage from "../../../../components/finance/SpendingPage";
import { SPENDING_VIEWS, type SpendingView } from "../../../../lib/routes";

export const metadata: Metadata = { title: "Beezips | Spendings" };

/** `?view=expenses` (or `purchases`, `fixedAssets`) opens on that list, so
 *  a link such as the dashboard's "View all expenses" lands on it. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { view } = await searchParams;
  const initialView = SPENDING_VIEWS.find((v): v is SpendingView => v === view);
  return (
    <RequirePermission permission="canViewCosts">
      <SpendingPage initialView={initialView} />
    </RequirePermission>
  );
}
