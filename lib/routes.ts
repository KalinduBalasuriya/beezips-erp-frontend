/**
 * Every route in the app, in one place.
 *
 * Components link to `ROUTES.*` rather than to literal strings so a path is
 * defined once and the compiler catches a rename everywhere it is used.
 */
export const ROUTES = {
  login: "/login",
  dashboard: "/dashboard",
  purchasing: "/purchasing",
  production: "/production",
  sales: "/sales-and-distribution",
  salesMovements: "/sales-and-distribution/movements",
  inventory: "/inventory",
  distributors: "/distributors",
  financeSpendings: "/finance/spendings",
  financeIncome: "/finance/income",
  financeProfitLoss: "/finance/profit-loss",
  financeBottleCosts: "/finance/bottle-costs",
  reports: "/reports",
  reportsReturnedBottles: "/reports/returned-bottles",
  users: "/users",
  settings: "/settings",
} as const;

/** Profile route for one distributor: who they are, what they owe, what they
 *  have bought in total. */
export function distributorRoute(name: string): string {
  return `${ROUTES.distributors}/${encodeURIComponent(name)}`;
}

/** Profile route for a distributor the API knows, by its database id. The
 *  name-based route above is kept for pages still built on the sales ledger,
 *  which knows distributors only by name; the profile resolves those names. */
export function distributorIdRoute(id: number): string {
  return `${ROUTES.distributors}/${id}`;
}

/** That distributor's statement — reached from "View sales" on the profile,
 *  rather than directly from a distributor's name. */
export function distributorSalesRoute(id: number): string {
  return `${distributorIdRoute(id)}/sales`;
}

/** What the Bottle movements page can be opened on; anything left out is not
 *  filtered. */
export interface BottleMovementFilters {
  /** ISO dates, yyyy-mm-dd */
  from?: string;
  to?: string;
  type?: "Issued" | "Returned";
  distributorId?: number;
  page?: number;
}

/** The Bottle movements page on the given filters, e.g. one distributor's
 *  returns. Page 1 is the default, so it stays out of the URL. */
export function bottleMovementsRoute({ page, ...filters }: BottleMovementFilters = {}): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value) params.set(name, String(value));
  }
  if (page && page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${ROUTES.salesMovements}?${query}` : ROUTES.salesMovements;
}

/** The lists the Spendings page switches between. */
export const SPENDING_VIEWS = ["purchases", "expenses", "fixedAssets"] as const;
export type SpendingView = (typeof SPENDING_VIEWS)[number];

/** The Spendings page opened on one of its views, e.g. its expenses. */
export function spendingsRoute(view: SpendingView): string {
  return `${ROUTES.financeSpendings}?view=${view}`;
}

/** True when `pathname` is `href` or one of its nested routes. */
export function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The login page, returning to `returnUrl` (a path in this app) afterwards. */
export function loginRoute(returnUrl: string): string {
  return `${ROUTES.login}?${new URLSearchParams({ returnUrl })}`;
}

/** Where to go after logging in: `value` when it is a path inside this app,
 *  else the dashboard. It comes from the query string, so anyone can craft it;
 *  an unchecked one could send a user to another site. */
export function safeReturnUrl(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return ROUTES.dashboard;
  /* browsers read `//host`, `/\host` and `/<tab>/host` as another site, so
     compare what the URL really resolves to, not just its first characters */
  const base = "http://internal.invalid";
  if (!URL.canParse(value, base)) return ROUTES.dashboard;
  const url = new URL(value, base);
  const path = url.pathname + url.search + url.hash;
  if (url.origin !== base || path.startsWith("//") || isRouteActive(url.pathname, ROUTES.login)) {
    return ROUTES.dashboard;
  }
  return path;
}
