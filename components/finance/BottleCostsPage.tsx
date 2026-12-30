"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Calculator, ChevronDown, Search } from "lucide-react";
import { getApiLoadErrorMessage } from "../../lib/api/errors";
import type { BottleCostRowDto, BottleCostsDto } from "../../lib/api/types";
import { shortDate, unitMoney } from "../../lib/format";
import { C, FONT_BODY, FONT_HEAD } from "../../lib/theme";
import { useGetBottleCostsQuery } from "../../store/api/bottleCostsApi";
import CategoryFilter from "../inventory/CategoryFilter";
import Field from "../ui/Field";
import PageHeader from "../ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import TextInput from "../ui/TextInput";
import BottleCostsTable, { AMBER } from "./BottleCostsTable";

/* ---------- the target margin ---------- */

const DEFAULT_MARGIN = 30;
const MAX_MARGIN = 89;
const MARGIN_KEY = "beezips.bottleCosts.targetMargin";
const RELOAD_DELAY_MS = 400;

/** The typed margin as a number, or null when it isn't one we can ask for. */
function parseMargin(text: string): number | null {
  if (text.trim() === "") return null;
  const n = Number(text);
  return n >= 0 && n <= MAX_MARGIN ? n : null;
}

/* storage can be blocked (private browsing); the page works without it */
function readSavedMargin(): number {
  try {
    return parseMargin(localStorage.getItem(MARGIN_KEY) ?? "") ?? DEFAULT_MARGIN;
  } catch {
    return DEFAULT_MARGIN;
  }
}

function saveMargin(margin: number) {
  try {
    localStorage.setItem(MARGIN_KEY, String(margin));
  } catch {
    /* not remembered, nothing else is lost */
  }
}

/* ---------- sections ---------- */

const card = { background: C.card, border: `1px solid ${C.line}`, fontFamily: FONT_BODY };
const CARD_CLASS = "rounded-xl p-3 sm:rounded-2xl sm:p-5";

/** Always with its year, e.g. "1 Sept 2026". */
const dateWithYear = (iso: string) => `${shortDate(iso)} ${iso.slice(0, 4)}`;

function OverheadsCard({ costs }: { costs: BottleCostsDto }) {
  const from = dateWithYear(costs.overheadPeriodFrom);
  const to = dateWithYear(costs.overheadPeriodTo);
  const basis = costs.overheadBasis && (
    <p className="text-[11px] mt-1.5 sm:text-xs" style={{ color: C.ink400 }}>
      {costs.overheadBasis}
    </p>
  );

  if (costs.overheadPerLitre === null) {
    return (
      <div
        role="status"
        className={`${CARD_CLASS} flex items-start gap-2.5`}
        style={{ ...card, background: C.brandSoft, border: `1px solid ${C.brandLine}` }}
      >
        <AlertTriangle size={16} color={AMBER} className="shrink-0 mt-0.5" aria-hidden />
        <div>
          <p className="text-[13px] leading-relaxed" style={{ color: AMBER }}>
            Overheads not included: no bottles were produced from {from} to {to} (the last 3 full
            months), so overheads can&apos;t be shared out per bottle. Full costs below are
            production cost only, so they are lower than the real cost.
          </p>
          {basis}
        </div>
      </div>
    );
  }

  const litres = costs.totalLitresProduced.toLocaleString("en-LK", { maximumFractionDigits: 2 });
  return (
    <div className={CARD_CLASS} style={card}>
      <p className="text-[13px] leading-relaxed" style={{ color: C.ink900 }}>
        Overheads: {unitMoney(costs.totalOverheads)} from {from} to {to} (last 3 full months) ·{" "}
        {litres} L produced ·{" "}
        <span className="font-semibold">{unitMoney(costs.overheadPerLitre)} per litre</span>.
        Production cost and last issue price always use the latest data.
      </p>
      {basis}
    </div>
  );
}

const EXPLANATION: { term: string; text: string }[] = [
  {
    term: "Production cost",
    text: "the latest production's cost per bottle (fruit/pulp, sugar, gas, bottle, lid, label).",
  },
  {
    term: "Overheads",
    text: "expenses + depreciation in the overhead period, divided by the litres produced, times the bottle size.",
  },
  { term: "Full cost", text: "production cost + overheads." },
  {
    term: "Suggested price",
    text: "full cost ÷ (1 − target margin). It's only a suggestion.",
  },
  { term: "Profit / margin", text: "at the last price you issued that bottle at." },
];

function Explanation() {
  return (
    <details className="group rounded-xl mt-3 sm:rounded-2xl sm:mt-5" style={card}>
      <summary
        className="flex items-center justify-between gap-3 px-3 min-h-11 cursor-pointer list-none text-[13px] font-semibold sm:px-5 sm:text-sm [&::-webkit-details-marker]:hidden"
        style={{ fontFamily: FONT_HEAD, color: C.ink900 }}
      >
        How these numbers are worked out
        <ChevronDown
          size={16}
          color={C.ink400}
          className="shrink-0 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <dl className="px-3 pb-3 space-y-1.5 text-[12px] sm:px-5 sm:pb-5 sm:text-[13px]">
        {EXPLANATION.map(({ term, text }) => (
          <div key={term}>
            <dt className="inline font-semibold" style={{ color: C.ink900 }}>
              {term}:
            </dt>{" "}
            <dd className="inline" style={{ color: C.ink600 }}>
              {text}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function LoadingCosts() {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading bottle costs">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

/* ---------- filters ---------- */

type StatusFilter = "All" | Extract<BottleCostRowDto["status"], "Loss" | "Below target" | "On target">;
const STATUS_FILTERS: StatusFilter[] = ["All", "Loss", "Below target", "On target"];

const withStatus = (rows: BottleCostRowDto[], status: StatusFilter) =>
  status === "All" ? rows : rows.filter((r) => r.status === status);

function CostsWithFilters({ costs, stale }: { costs: BottleCostsDto; stale: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All");

  const search = query.trim().toLowerCase();
  const rows = withStatus(costs.rows, status).filter((r) =>
    r.flavorName.toLowerCase().includes(search),
  );

  return (
    <>
      <div className="flex flex-col gap-2.5 mb-3 sm:flex-row sm:items-center sm:gap-3 sm:mb-5">
        <div
          className="flex items-center gap-2 rounded-full px-3.5 py-1.5 min-h-11 w-full sm:w-auto shrink-0"
          style={{ background: C.card, border: `1px solid ${C.line}` }}
        >
          <Search size={15} color={C.ink400} className="shrink-0" aria-hidden />
          <input
            placeholder="Search flavors..."
            aria-label="Search bottle costs by flavor name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="text-base sm:text-sm outline-none bg-transparent w-full sm:w-47.5 min-w-0"
            style={{ fontFamily: FONT_BODY, color: C.ink900 }}
          />
        </div>
        <CategoryFilter
          options={STATUS_FILTERS.map((s) => ({
            value: s,
            label: s,
            count: withStatus(costs.rows, s).length,
          }))}
          value={status}
          onChange={setStatus}
          label="Filter bottle costs by status"
        />
      </div>

      {/* dimmed while the prices for a new margin load */}
      <div aria-busy={stale} className={`transition-opacity ${stale ? "opacity-60" : ""}`}>
        {rows.length === 0 ? (
          <EmptyState message="No bottles match your search and filter." />
        ) : (
          <BottleCostsTable rows={rows} targetMarginPercent={costs.targetMarginPercent} />
        )}
      </div>
    </>
  );
}

/* ---------- the page ---------- */

function BottleCosts() {
  const [marginText, setMarginText] = useState(() => String(readSavedMargin()));
  /* the margin asked for: what is typed, once typing pauses */
  const [margin, setMargin] = useState(readSavedMargin);
  const typedMargin = parseMargin(marginText);

  useEffect(() => {
    if (typedMargin === null || typedMargin === margin) return;
    const timer = setTimeout(() => {
      setMargin(typedMargin);
      saveMargin(typedMargin);
    }, RELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typedMargin, margin]);

  /* `data` keeps the previous margin's figures while new ones load; they stay
     labelled with the margin they came with */
  const { data, isError, error, isFetching, refetch } = useGetBottleCostsQuery({
    targetMarginPercent: margin,
  });
  const failed = isError && !isFetching;
  const costs = isError ? undefined : data;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-3 mb-3 sm:gap-5 sm:mb-5 lg:grid-cols-2">
        {/* Field brings its own bottom margin */}
        <div className={`${CARD_CLASS} pb-0 sm:pb-1`} style={card}>
          <Field
            label="Target margin %"
            hint="Suggested price = full cost ÷ (1 − target margin). The price you issue at is always your decision."
            error={typedMargin === null ? `Enter a margin from 0 to ${MAX_MARGIN}.` : undefined}
          >
            <span className="block sm:max-w-40">
              <TextInput
                type="number"
                inputMode="decimal"
                step={1}
                min={0}
                max={MAX_MARGIN}
                aria-label="Target margin %"
                aria-invalid={typedMargin === null}
                value={marginText}
                onChange={(e) => setMarginText(e.target.value)}
              />
            </span>
          </Field>
        </div>
        {costs ? (
          <OverheadsCard costs={costs} />
        ) : (
          !failed && <Skeleton className="h-20 w-full rounded-xl" />
        )}
      </div>

      {failed ? (
        <ErrorState
          message={getApiLoadErrorMessage(error, "Bottle costs could not be loaded.")}
          onRetry={() => refetch()}
        />
      ) : !costs ? (
        <LoadingCosts />
      ) : costs.rows.length === 0 ? (
        <EmptyState message="No flavors yet." />
      ) : (
        <CostsWithFilters costs={costs} stale={isFetching} />
      )}
    </>
  );
}

const noSubscription = () => () => {};

/** What each bottle costs to make, and the price that would reach a target
 *  margin. */
export default function BottleCostsPage() {
  /* the saved margin is only known in the browser: wait for it, so the page
     neither mismatches the server's HTML nor loads the default margin first */
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-7">
      <PageHeader
        icon={Calculator}
        title="Bottle costs"
        subtitle="What each bottle costs to make, and a suggested price"
      />
      {inBrowser ? <BottleCosts /> : <LoadingCosts />}
      <Explanation />
    </div>
  );
}
