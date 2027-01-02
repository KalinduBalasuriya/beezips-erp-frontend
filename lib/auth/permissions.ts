import { useMemo } from "react";
import { useAppSelector } from "../../store/hooks";
import { selectUserRole } from "../../store/slices/authSlice";
import type { ModalType } from "../types";
import type { UserRole } from "./roles";

/**
 * What each role may do. Every role check in the app goes through here, so
 * pages ask for a permission and never compare role names.
 *
 * This only decides what to show. The API enforces the same rules itself.
 */
const ALLOWED_ROLES = {
  /** profit and loss, bottle costs, cost reports, spending, expenses, fixed assets */
  canViewCosts: ["Owner", "Manager"],
  canEditProduction: ["Owner", "Manager", "Production"],
  canEditSales: ["Owner", "Manager", "Sales"],
  canManageUsers: ["Owner"],
} as const satisfies Record<string, readonly UserRole[]>;

/** Shown beside a figure the API left out because the user may not see costs. */
export const COSTS_HIDDEN_NOTE = `Only ${ALLOWED_ROLES.canViewCosts.join(" and ")} can see this.`;

export type Permission = keyof typeof ALLOWED_ROLES;
export type Permissions = Readonly<Record<Permission, boolean>>;

/** No role, or one this app does not know, is allowed nothing. */
export function permissionsFor(role: string | null): Permissions {
  const can = (permission: Permission) =>
    ALLOWED_ROLES[permission].some((allowed) => allowed === role);
  return {
    canViewCosts: can("canViewCosts"),
    canEditProduction: can("canEditProduction"),
    canEditSales: can("canEditSales"),
    canManageUsers: can("canManageUsers"),
  };
}

/** What the signed-in user may do. */
export function usePermissions(): Permissions {
  const role = useAppSelector(selectUserRole);
  return useMemo(() => permissionsFor(role), [role]);
}

/** What each shared form needs, by the rule on the endpoint it saves to. */
export const FORM_PERMISSIONS: Record<Exclude<ModalType, null>, Permission> = {
  purchase: "canEditProduction",
  pulpExtraction: "canEditProduction",
  production: "canEditProduction",
  rawMaterial: "canEditProduction",
  flavor: "canEditProduction",
  distributor: "canEditSales",
  issue: "canEditSales",
  income: "canEditSales",
  /* expenses and fixed assets belong to the cost areas */
  expense: "canViewCosts",
  fixedAsset: "canViewCosts",
  user: "canManageUsers",
  editUser: "canManageUsers",
  changeRole: "canManageUsers",
  resetPassword: "canManageUsers",
  deactivateUser: "canManageUsers",
};
