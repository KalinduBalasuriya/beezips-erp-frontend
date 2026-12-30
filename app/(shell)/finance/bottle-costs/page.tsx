import type { Metadata } from "next";
import BottleCostsPage from "../../../../components/finance/BottleCostsPage";

export const metadata: Metadata = { title: "Beezips | Bottle costs" };

export default function Page() {
  return <BottleCostsPage />;
}
