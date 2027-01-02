import type { BottleCostRowDto } from "./api/types";

/**
 * How the rates typed on the Issue Stock form compare with what the bottles
 * cost. Advice only: the user decides the price, so nothing here validates.
 */

export type BottleSizeName = "Small" | "Large";

/** Always two decimals, e.g. "150.00Rs", so price, cost and loss line up. */
const exactMoney = (n: number) =>
  `${n.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}Rs`;

/** The cost of one flavor in one size; the API may send either casing. */
export function findBottleCost(
  costs: BottleCostRowDto[],
  flavorId: string,
  size: BottleSizeName,
): BottleCostRowDto | undefined {
  return costs.find(
    (c) =>
      String(c.flavorId) === flavorId && c.bottleSize.toUpperCase() === size.toUpperCase(),
  );
}

/** One bottle being issued: its cost and the rate typed for its size. */
export interface PricedBottle {
  cost: BottleCostRowDto;
  size: BottleSizeName;
  /** as typed; blank until the user enters one */
  price: string;
}

/** Bottles priced below cost, one line each, and those priced between cost
 *  and the suggested price, as one combined line. */
export function priceAdvice(bottles: PricedBottle[]): {
  belowCost: string[];
  belowSuggested: string | null;
} {
  const belowCost: string[] = [];
  const belowSuggested: string[] = [];

  for (const { cost, size, price: typed } of bottles) {
    const price = Number(typed);
    if (typed.trim() === "" || !(price >= 0) || cost.fullCost === null) continue;

    const name = `${cost.flavorName} ${size}`;
    if (price < cost.fullCost) {
      const overheads = cost.overheadPerBottle === null ? " (overheads not included)" : "";
      belowCost.push(
        `${name} costs ${exactMoney(cost.fullCost)} per bottle${overheads}. ` +
          `At ${exactMoney(price)} you lose ${exactMoney(cost.fullCost - price)} per bottle.`,
      );
    } else if (cost.suggestedPrice !== null && price < cost.suggestedPrice) {
      belowSuggested.push(`${name} (${exactMoney(cost.suggestedPrice)})`);
    }
  }

  return {
    belowCost,
    belowSuggested: belowSuggested.length
      ? `Below the suggested price for: ${belowSuggested.join(", ")}.`
      : null,
  };
}

/** The hint beside one size's rate, or null when none of its flavors has a
 *  cost yet. */
export function priceHint(costs: BottleCostRowDto[]): string | null {
  const fullCosts = costs.flatMap((c) => (c.fullCost === null ? [] : [c.fullCost]));
  const suggested = costs.flatMap((c) =>
    c.fullCost === null || c.suggestedPrice === null ? [] : [c.suggestedPrice],
  );
  if (fullCosts.length === 0) return null;
  const lowest = `Lowest full cost: ${exactMoney(Math.min(...fullCosts))}`;
  return suggested.length
    ? `${lowest} · Suggested: ${exactMoney(Math.max(...suggested))}`
    : lowest;
}
