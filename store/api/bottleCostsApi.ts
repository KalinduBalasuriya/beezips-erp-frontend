import { baseApi } from "./baseApi";
import type { BottleCostsDto } from "../../lib/api/types";

export const bottleCostsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /* productions, stock issues, expenses, fixed assets and new flavors all
       change these figures; each of those mutations already invalidates
       "Inventory", "ProfitAndLoss" or both */
    /* without a target margin the API uses its own default */
    getBottleCosts: build.query<BottleCostsDto, { targetMarginPercent?: number }>({
      query: ({ targetMarginPercent }) => ({
        url: "/bottle-costs",
        params: { targetMarginPercent },
      }),
      providesTags: ["Inventory", "ProfitAndLoss"],
    }),
  }),
});

export const { useGetBottleCostsQuery } = bottleCostsApi;
