import { Fragment } from "react";
import { money, qty as fmtQty, unitMoney, EMPTY_VALUE } from "../../lib/format";
import { C, FONT_MONO } from "../../lib/theme";
import HoverBreakdown from "../ui/HoverBreakdown";

/** The kinds of bottle in a return, e.g. ["30 unsold", "10 expired"]. A kind
 *  with none is left out, so a return of one kind still says which it was. */
const kindCounts = (unsold: number, expired: number): string[] => [
  ...(unsold > 0 ? [`${fmtQty(unsold)} unsold`] : []),
  ...(expired > 0 ? [`${fmtQty(expired)} expired`] : []),
];

/** Muted parts on one line, which in a narrow column breaks only between them. */
function MutedParts({ parts, className }: { parts: string[]; className: string }) {
  if (parts.length === 0) return null;
  return (
    <span className={`block text-[11px] ${className}`} style={{ color: C.ink400 }}>
      {parts.map((part, i) => (
        <Fragment key={part}>
          {i > 0 && " "}
          <span className="whitespace-nowrap">
            {part}
            {i < parts.length - 1 && " ·"}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** How many returned bottles were unsold and how many expired. */
export function ReturnKindCounts({ unsold, expired }: { unsold: number; expired: number }) {
  /* the margin keeps it clear of the underline on the figure above */
  return <MutedParts parts={kindCounts(unsold, expired)} className="mt-1.5" />;
}

/** What the unsold and the expired bottles of a return were worth. */
export function ReturnKindValues({ unsold, expired }: { unsold: number; expired: number }) {
  return (
    <MutedParts
      parts={[
        ...(unsold > 0 ? [`Unsold ${money(unsold)}`] : []),
        ...(expired > 0 ? [`Expired ${money(expired)}`] : []),
      ]}
      className="mt-0.5"
    />
  );
}

interface PricedBottlesProps {
  size: "Large" | "Small";
  /** which way the bottles went */
  direction: "issued" | "returned";
  quantity: number;
  /** "mixed" when the bottles were not all priced alike */
  unitPrice: number | "mixed" | null;
  /** the two kinds of return; both 0 on an issue */
  unsold: number;
  expired: number;
  byFlavor: { flavorName: string; quantity: number; unsold: number; expired: number }[];
  /** where the surrounding cards give way to a table: 44px to tap below it */
  tableFrom: "lg" | "xl";
}

/**
 * Bottles moved at one size, over their unit price, opening to the flavors
 * behind the figure on hover or tap. A return says whether its bottles were
 * unsold or expired, and how many of each when it holds both.
 */
export default function PricedBottles({
  size,
  direction,
  quantity,
  unitPrice,
  unsold,
  expired,
  byFlavor,
  tableFrom,
}: PricedBottlesProps) {
  if (quantity === 0) {
    return <span style={{ fontFamily: FONT_MONO, color: C.ink400 }}>{EMPTY_VALUE}</span>;
  }

  const noun = `bottles ${direction}`;
  return (
    <>
      {/* a click here is for the breakdown, not for a table row that opens */}
      <div className="inline-block" onClick={(event) => event.stopPropagation()}>
        <HoverBreakdown
          trigger={
            <span className="block whitespace-nowrap" style={{ fontFamily: FONT_MONO }}>
              <span className="block" style={{ color: C.ink900 }}>
                {fmtQty(quantity)}
              </span>
              {unitPrice !== null && (
                <span className="block text-[11px]" style={{ color: C.ink400 }}>
                  @ {unitPrice === "mixed" ? unitPrice : unitMoney(unitPrice)}
                </span>
              )}
            </span>
          }
          title={`${size} ${noun} by flavor`}
          rows={byFlavor.map((f) => ({
            label: f.flavorName,
            value: fmtQty(f.quantity),
            note: kindCounts(f.unsold, f.expired).join(" · ") || undefined,
          }))}
          total={fmtQty(quantity)}
          ariaLabel={`${fmtQty(quantity)} ${size.toLowerCase()} ${noun}. Show breakdown by flavor`}
          triggerClassName={`text-[13px] min-h-11 min-w-11 ${
            tableFrom === "lg"
              ? "lg:text-sm lg:min-h-0 lg:min-w-0"
              : "xl:text-sm xl:min-h-0 xl:min-w-0"
          }`}
        />
      </div>
      <ReturnKindCounts unsold={unsold} expired={expired} />
    </>
  );
}
