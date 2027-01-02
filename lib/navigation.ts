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
  UserCog,
} from "lucide-react";
import type { Permissions } from "./auth/permissions";
import { ROUTES } from "./routes";
import type { NavItem } from "./types";

/* Finance is a collapsible group; its children are the only place Spendings,
   Income, Profit & Loss and Bottle costs appear in the nav (spec §4). */
const NAV: NavItem[] = [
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
      {
        label: "Spendings",
        icon: Receipt,
        href: ROUTES.financeSpendings,
        permission: "canViewCosts",
      },
      { label: "Income", icon: HandCoins, href: ROUTES.financeIncome },
      {
        label: "Profit & Loss",
        icon: TrendingUp,
        href: ROUTES.financeProfitLoss,
        permission: "canViewCosts",
      },
      {
        label: "Bottle costs",
        icon: Calculator,
        href: ROUTES.financeBottleCosts,
        permission: "canViewCosts",
      },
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
  { label: "Users", icon: UserCog, href: ROUTES.users, permission: "canManageUsers" },
  { label: "Settings", icon: Settings, href: ROUTES.settings },
];

/** The menu for a user with `permissions`. A group left with nothing in it goes
 *  too, unless it has a page of its own. */
export function visibleNav(permissions: Permissions, items: NavItem[] = NAV): NavItem[] {
  return items
    .filter((item) => !item.permission || permissions[item.permission])
    .map((item) =>
      item.children ? { ...item, children: visibleNav(permissions, item.children) } : item,
    )
    .filter((item) => item.href || item.children?.length);
}
