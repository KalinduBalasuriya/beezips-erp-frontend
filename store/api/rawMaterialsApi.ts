import { baseApi } from "./baseApi";
import type {
  CreateRawMaterialRequest,
  CreateRawMaterialResponse,
  PulpDto,
  RawMaterialDto,
  RawMaterialPurpose,
} from "../../lib/api/types";

export const rawMaterialsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The materials a form may offer. The API filters by purpose: production
     *  leaves out fruit and the packaging it derives from the bottle counts,
     *  purchase lists what can be bought in. Each purpose is its own cache
     *  entry. The lists carry no stock levels, so stock-changing saves don't
     *  invalidate them. */
    getSelectableRawMaterials: build.query<RawMaterialDto[], RawMaterialPurpose>({
      query: (purpose) => ({
        url: "/raw-materials/selectable",
        params: { purpose },
      }),
      providesTags: (result) => [
        { type: "RawMaterial", id: "SELECTABLE" },
        ...(result ?? []).map(({ id }) => ({
          type: "RawMaterial" as const,
          id,
        })),
      ],
    }),

    /** Pulps with their stock on hand. Unlike the lists above these figures
     *  move with every extraction and production, so they share the Inventory
     *  tag those saves invalidate. */
    getPulps: build.query<PulpDto[], void>({
      query: () => "/raw-materials/pulps",
      providesTags: ["Inventory"],
    }),

    createRawMaterial: build.mutation<CreateRawMaterialResponse, CreateRawMaterialRequest>({
      query: (body) => ({ url: "/raw-materials", method: "POST", body }),
      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: "RawMaterial", id: "SELECTABLE" }, "Inventory"],
    }),
  }),
});

export const {
  useGetSelectableRawMaterialsQuery,
  useGetPulpsQuery,
  useCreateRawMaterialMutation,
} = rawMaterialsApi;
