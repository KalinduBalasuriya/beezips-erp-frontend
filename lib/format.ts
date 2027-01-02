/** Placeholder for a value a record genuinely doesn't have (spec §42), or that
 *  the API hides from this user by sending null. */
export const EMPTY_VALUE = "—";

/** Whole rupees; a missing amount is a dash, never a 0. */
export function money(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return EMPTY_VALUE;
  const v = Number(n) || 0;
  return v.toLocaleString("en-LK", { maximumFractionDigits: 0 }) + "Rs";
}

/** A unit price keeps its cents, so quantity × price visibly equals the amount. */
export function unitMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return EMPTY_VALUE;
  return `${n.toLocaleString("en-LK", { maximumFractionDigits: 2 })}Rs`;
}

/** Plain integer with thousands separators, e.g. `1,900`; a dash when missing. */
export function qty(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return EMPTY_VALUE;
  const v = Number(n) || 0;
  return v.toLocaleString("en-LK", { maximumFractionDigits: 0 });
}

/** Compact business date for dense table cells and cards, e.g. `17 Aug`. */
export function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Full numeric business date, e.g. `08/17/2026`. */
export function fullDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
}

/** The day of a UTC date-time on this device's calendar, e.g. `2 Jan 2027`. */
export function localDate(isoUtc: string): string {
  /* without a zone, browsers would read the time as local instead of UTC */
  const hasZone = /(Z|[+-]\d{2}:\d{2})$/i.test(isoUtc);
  const d = new Date(hasZone ? isoUtc : `${isoUtc}Z`);
  if (Number.isNaN(d.getTime())) return isoUtc;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
