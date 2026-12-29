import type {
  CreateRawMaterialRequest,
  CreateRawMaterialResponse,
  RawMaterialUnit,
} from "./api/types";
import type { RawMaterialOutput } from "./schemas";

/** How each API unit reads beside a quantity. */
export const UNIT_LABEL: Record<RawMaterialUnit, string> = {
  Kg: "kg",
  G: "g",
  L: "L",
  Ml: "ml",
  Pcs: "pcs",
  Cylinder: "cylinders",
};

/** The units a raw material can be measured in. */
export const RAW_MATERIAL_UNITS: readonly RawMaterialUnit[] = [
  "Kg",
  "G",
  "L",
  "Ml",
  "Pcs",
  "Cylinder",
];

/** What the API names a fruit's pulp by default: "Mango fruit" and "Mango"
 *  both give "Mango pulp". Blank while the fruit has no name yet. */
export function defaultPulpName(fruitName: string): string {
  const name = fruitName.trim().replace(/ fruit$/i, "");
  return name ? `${name} pulp` : "";
}

/** Confirms a saved raw material, naming the pulp a fruit brought with it. */
export function rawMaterialSavedMessage({ name, pulpName }: CreateRawMaterialResponse): string {
  return pulpName ? `${name} added, along with ${pulpName}` : `${name} added`;
}

/** The validated form as the body of POST /raw-materials. Only a fruit has a
 *  pulp to describe. */
export function toCreateRawMaterialRequest(form: RawMaterialOutput): CreateRawMaterialRequest {
  const material = {
    name: form.name,
    unit: form.unit,
    inventoryCategory: form.category,
    reorderLevel: form.reorderLevel,
  };
  return form.category === "Fruits"
    ? {
        ...material,
        pulpName: form.pulpName || null,
        pulpReorderLevel: form.pulpReorderLevel,
      }
    : material;
}
