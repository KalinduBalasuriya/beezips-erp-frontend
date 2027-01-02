/**
 * The role names, as the API names them. For listing and choosing a role only;
 * what a role may do is decided in ./permissions.
 */
export const USER_ROLES = ["Owner", "Manager", "Production", "Sales", "Viewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** What a new user starts as: the role that can do the least. */
export const DEFAULT_USER_ROLE: UserRole = "Viewer";
