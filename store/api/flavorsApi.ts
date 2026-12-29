import { baseApi } from "./baseApi";
import type { CreateFlavorRequest, FlavorDto } from "../../lib/api/types";

export const flavorsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFlavors: build.query<FlavorDto[], void>({
      query: () => "/flavors",
      providesTags: (result) => [
        { type: "Flavor", id: "LIST" },
        ...(result ?? []).map(({ id }) => ({ type: "Flavor" as const, id })),
      ],
    }),

    /* a new fruit also creates two raw materials, so the stock and the lists
       the purchase and pulp forms offer are stale too */
    createFlavor: build.mutation<FlavorDto, CreateFlavorRequest>({
      query: (body) => ({ url: "/flavors", method: "POST", body }),
      invalidatesTags: (_result, error) =>
        error
          ? []
          : [
              { type: "Flavor", id: "LIST" },
              { type: "RawMaterial", id: "SELECTABLE" },
              "Inventory",
            ],
    }),
  }),
});

export const { useGetFlavorsQuery, useCreateFlavorMutation } = flavorsApi;
