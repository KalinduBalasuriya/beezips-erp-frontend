import {
  LayoutDashboard,
  ShoppingCart,
  Factory,
  Truck,
  ClipboardList,
  ArrowLeftRight,
  Boxes,
  Users,
  FileBarChart,
  Undo2,
  Wallet,
  Receipt,
  HandCoins,
  TrendingUp,
  Calculator,
  Settings,
} from "lucide-react";
import { ROUTES } from "./routes";
import type { NavItem } from "./types";

/* Finance is a collapsible group; its children are the only place Spendings,
   Income, Profit & Loss and Bottle costs appear in the nav (spec §4). */
export const NAV: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: ROUTES.dashboard },
  { label: "Purchasing", icon: ShoppingCart, href: ROUTES.purchasing },
  { label: "Production", icon: Factory, href: ROUTES.production },
  {
    label: "Sales & distribution",
    icon: Truck,
    children: [
      { label: "Sales overview", icon: ClipboardList, href: ROUTES.sales },
      {
        label: "Bottle movements",
        icon: ArrowLeftRight,
        href: ROUTES.salesMovements,
      },
    ],
  },
  { label: "Inventory", icon: Boxes, href: ROUTES.inventory },
  { label: "Distributors", icon: Users, href: ROUTES.distributors },
  {
    label: "Finance",
    icon: Wallet,
    children: [
      { label: "Spendings", icon: Receipt, href: ROUTES.financeSpendings },
      { label: "Income", icon: HandCoins, href: ROUTES.financeIncome },
      {
        label: "Profit & Loss",
        icon: TrendingUp,
        href: ROUTES.financeProfitLoss,
      },
      { label: "Bottle costs", icon: Calculator, href: ROUTES.financeBottleCosts },
    ],
  },
  {
    label: "Reports",
    icon: FileBarChart,
    href: ROUTES.reports,
    children: [
      {
        label: "Returned bottles",
        icon: Undo2,
        href: ROUTES.reportsReturnedBottles,
      },
    ],
  },
  { label: "Settings", icon: Settings, href: ROUTES.settings },
];
