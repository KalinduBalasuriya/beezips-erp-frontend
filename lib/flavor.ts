import type { CreateFlavorRequest, FlavorDto, InventoryDto } from "./api/types";
import type { FlavorOutput } from "./schemas";

/** The names a new fruit and its pulp take from their flavor, until the user
 *  types others. Blank while the flavor has no name yet. */
export function defaultFruitNames(flavorName: string): { fruit: string; pulp: string } {
  const name = flavorName.trim();
  return name ? { fruit: `${name} fruit`, pulp: `${name} pulp` } : { fruit: "", pulp: "" };
}

/** Fruits in stock records that no single-fruit flavor uses yet — a fruit's
 *  pulp can belong to only one. */
export function unusedFruits(
  inventory: InventoryDto,
  flavors: FlavorDto[],
): { id: number; name: string }[] {
  const used = new Set(flavors.map((f) => f.fruitRawMaterialId));
  return inventory.items.flatMap((item) =>
    item.itemType === "RawMaterial" &&
    item.category === "Fruits" &&
    item.rawMaterialId !== null &&
    !used.has(item.rawMaterialId)
      ? [{ id: item.rawMaterialId, name: item.name }]
      : [],
  );
}

/** The validated form as the body of POST /flavors. Only what the chosen kind
 *  of flavor takes is sent: the API rejects a blend that names a fruit. */
export function toCreateFlavorRequest(flavor: FlavorOutput): CreateFlavorRequest {
  const shared = {
    name: flavor.name,
    smallReorderLevel: flavor.smallReorderLevel,
    largeReorderLevel: flavor.largeReorderLevel,
  };
  switch (flavor.kind) {
    case "multi":
      return { ...shared, type: "Multi" };
    case "existingFruit":
      return { ...shared, type: "Single", existingFruitRawMaterialId: flavor.fruitId };
    case "newFruit":
      return {
        ...shared,
        type: "Single",
        newFruit: {
          fruitName: flavor.fruitName,
          pulpName: flavor.pulpName,
          fruitReorderLevel: flavor.fruitReorderLevel,
          pulpReorderLevel: flavor.pulpReorderLevel,
        },
      };
  }
}
