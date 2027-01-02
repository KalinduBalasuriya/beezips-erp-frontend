import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./baseQuery";

/** Cache tags shared by every feature slice, so a mutation in one feature can
 *  refresh a query in another (e.g. a production changing inventory). */
export const TAG_TYPES = [
  "Flavor",
  "RawMaterial",
  "Production",
  "Purchase",
  "Expense",
  "FixedAsset",
  "Spending",
  "Distributor",
  "DistributorAccount",
  "SalesDistribution",
  "Income",
  "CostReport",
  "ProfitAndLoss",
  "Inventory",
  "User",
] as const;

/**
 * The single RTK Query API for the Beezips ERP backend.
 *
 * Features add their endpoints with `baseApi.injectEndpoints` in their own
 * file rather than growing this one, which keeps one cache, one middleware and
 * one place that adds the access token.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: TAG_TYPES,
  endpoints: () => ({}),
});
