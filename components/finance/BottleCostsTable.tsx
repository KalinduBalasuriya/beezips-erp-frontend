import type { ReactNode } from "react";
import type { BottleCostRowDto } from "../../lib/api/types";
import { EMPTY_VALUE, qty, unitMoney } from "../../lib/format";
import { dateText } from "../../lib/period";
import { C, FONT_BODY, FONT_MONO } from "../../lib/theme";

/** Dark amber, readable on white and on the pale honey wash. */
export const AMBER = "#9A6700";

const GREY_TONE = { background: C.line, color: C.ink600 };
const STATUS_TONE: Record<BottleCostRowDto["status"], { background: string; color: string }> = {
  Loss: { background: C.dangerBg, color: C.danger },
  "Below target": { background: C.brandSoft, color: AMBER },
  "On target": { background: C.successBg, color: C.success },
  "No price yet": GREY_TONE,
  "No cost yet": GREY_TONE,
};

function StatusBadge({ status }: { status: BottleCostRowDto["status"] }) {
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0 whitespace-nowrap"
      style={STATUS_TONE[status] ?? GREY_TONE}
    >
      {status}
    </span>
  );
}

/* the API may send either casing */
const isSmall = (row: BottleCostRowDto) => row.bottleSize.toUpperCase() === "SMALL";
const sizeLabel = (row: BottleCostRowDto) => (isSmall(row) ? "Small" : "Large");
const typeLabel = (row: BottleCostRowDto) =>
  row.flavorType.toUpperCase() === "SINGLE" ? "Single" : "Blend";

const signColor = (n: number) => (n < 0 ? C.danger : C.success);
const percentText = (n: number) => `${n.toLocaleString("en-LK", { maximumFractionDigits: 2 })}%`;

/** A figure, or a muted dash when there is none. */
function Figure({
  value,
  format = unitMoney,
  color = C.ink900,
  bold = false,
}: {
  value: number | null;
  format?: (n: number) => string;
  color?: string;
  bold?: boolean;
}) {
  if (value === null) return <span style={{ color: C.ink400 }}>{EMPTY_VALUE}</span>;
  return (
    <span
      className={`whitespace-nowrap ${bold ? "font-bold" : ""}`}
      style={{ fontFamily: FONT_MONO, color }}
    >
      {format(value)}
    </span>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <span className="block text-[11px] whitespace-nowrap" style={{ color: C.ink400 }}>
      {children}
    </span>
  );
}

interface Column {
  label: string;
  cell: (row: BottleCostRowDto) => ReactNode;
  /** the suggested price stands out from the figures around it */
  highlight?: boolean;
}

/* the money columns, shared by the table and the phone cards */
const COLUMNS: Column[] = [
  {
    label: "Production cost",
    cell: (r) => (
      <>
        <Figure value={r.latestProductionCost} />
        {r.latestProductionDate && <Note>latest, {dateText(r.latestProductionDate)}</Note>}
        {r.stockOnHandCost !== null && (
          <Note>
            in stock: {unitMoney(r.stockOnHandCost)} ({qty(r.inStock)} btl)
          </Note>
        )}
      </>
    ),
  },
  { label: "Overheads", cell: (r) => <Figure value={r.overheadPerBottle} /> },
  { label: "Full cost", cell: (r) => <Figure value={r.fullCost} bold /> },
  { label: "Suggested price", cell: (r) => <Figure value={r.suggestedPrice} />, highlight: true },
  {
    label: "Last issue price",
    cell: (r) => (
      <>
        <Figure value={r.lastIssuePrice} />
        {r.lastIssuePrice !== null && r.lastIssueDate && <Note>{dateText(r.lastIssueDate)}</Note>}
      </>
    ),
  },
  {
    label: "Profit / bottle",
    cell: (r) => <Figure value={r.profitPerBottle} color={signColor(r.profitPerBottle ?? 0)} />,
  },
  {
    label: "Margin",
    cell: (r) => (
      <Figure
        value={r.marginPercent}
        format={percentText}
        /* coloured like the profit it comes from */
        color={signColor(r.profitPerBottle ?? r.marginPercent ?? 0)}
      />
    ),
  },
];

/** One entry per flavor, in the order the API sent them, Small before Large. */
function groupByFlavor(rows: BottleCostRowDto[]): BottleCostRowDto[][] {
  const groups = new Map<number, BottleCostRowDto[]>();
  for (const row of rows) {
    const group = groups.get(row.flavorId);
    if (group) group.push(row);
    else groups.set(row.flavorId, [row]);
  }
  return [...groups.values()].map((group) =>
    group.sort((a, b) => Number(isSmall(b)) - Number(isSmall(a))),
  );
}

interface BottleCostsTableProps {
  rows: BottleCostRowDto[];
  /** the margin the suggested prices were worked out at */
  targetMarginPercent: number;
}

/** What each flavor and size costs: a card per flavor on a phone, a table
 *  from `md` up. */
export default function BottleCostsTable({ rows, targetMarginPercent }: BottleCostsTableProps) {
  const groups = groupByFlavor(rows);
  const targetHint = `at ${targetMarginPercent}%`;

  return (
    <>
      <ul className="md:hidden space-y-2.5">
        {groups.map((group) => (
          <li
            key={group[0].flavorId}
            className="rounded-xl p-3"
            style={{ background: C.card, border: `1px solid ${C.line}`, fontFamily: FONT_BODY }}
          >
            <p className="text-[13px] font-semibold" style={{ color: C.ink900 }}>
              {group[0].flavorName}
              <span className="ml-1.5 text-[11px] font-normal" style={{ color: C.ink400 }}>
                {typeLabel(group[0])}
              </span>
            </p>
            {group.map((row) => (
              <div
                key={row.bottleSize}
                className="mt-2 pt-2"
                style={{ borderTop: `1px solid ${C.line}` }}
              >
                <div className="flex items-center justify-between gap-3 mb-1">
                  <p className="text-[12px] font-semibold" style={{ color: C.ink700 }}>
                    {sizeLabel(row)}{" "}
                    <span className="font-normal" style={{ color: C.ink400 }}>
                      {row.volumeMl} ml
                    </span>
                  </p>
                  <StatusBadge status={row.status} />
                </div>
                <dl>
                  {COLUMNS.map((c) => (
                    <div
                      key={c.label}
                      className="flex items-start justify-between gap-3 rounded-md px-1.5 -mx-1.5 py-1"
                      style={c.highlight ? { background: C.brandSoft } : undefined}
                    >
                      <dt className="text-[11px] leading-5" style={{ color: C.ink600 }}>
                        {c.label}
                        {c.highlight && ` (${targetHint})`}
                      </dt>
                      <dd className="text-[13px] text-right">{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <div
        className="hidden md:block rounded-2xl overflow-hidden"
        style={{ background: C.card, border: `1px solid ${C.line}` }}
      >
        <div className="overflow-x-auto scroll-touch">
          <table className="w-full text-[13px]" style={{ fontFamily: FONT_BODY }}>
            <thead>
              <tr className="text-[11px] uppercase tracking-wide" style={{ color: C.ink400 }}>
                <th scope="col" className="text-left align-bottom font-medium pl-5 pr-2 py-2.5">
                  Flavor
                </th>
                <th scope="col" className="text-left align-bottom font-medium px-2 py-2.5">
                  Size
                </th>
                {COLUMNS.map((c) => (
                  <th
                    key={c.label}
                    scope="col"
                    className="text-right align-bottom font-medium px-2 py-2.5"
                    style={c.highlight ? { background: C.brandSoft, color: C.ink600 } : undefined}
                  >
                    {c.label}
                    {c.highlight && (
                      <span className="block text-[10px] normal-case tracking-normal whitespace-nowrap">
                        {targetHint}
                      </span>
                    )}
                  </th>
                ))}
                <th scope="col" className="text-left align-bottom font-medium pl-3 pr-5 py-2.5">
                  Status
                </th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group[0].flavorId}>
                {group.map((row, i) => (
                  <tr key={row.bottleSize} style={{ borderTop: `1px solid ${C.line}` }}>
                    {i === 0 && (
                      <th
                        scope="rowgroup"
                        rowSpan={group.length}
                        className="text-left align-top font-medium pl-5 pr-2 py-2.5"
                        style={{ color: C.ink900 }}
                      >
                        {row.flavorName}
                        <Note>
                          <span className="font-normal">{typeLabel(row)}</span>
                        </Note>
                      </th>
                    )}
                    <td className="align-top px-2 py-2.5" style={{ color: C.ink600 }}>
                      {sizeLabel(row)}
                      <Note>{row.volumeMl} ml</Note>
                    </td>
                    {COLUMNS.map((c) => (
                      <td
                        key={c.label}
                        className="text-right align-top px-2 py-2.5"
                        style={c.highlight ? { background: C.brandSoft } : undefined}
                      >
                        {c.cell(row)}
                      </td>
                    ))}
                    <td className="align-top pl-3 pr-5 py-2.5">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </div>
    </>
  );
}
