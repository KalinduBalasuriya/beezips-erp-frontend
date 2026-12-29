import type { ReactNode } from "react";
import { C } from "../../lib/theme";
import { Skeleton } from "../ui/States";

/** One item being edited: its name, then two settings side by side — below the
 *  name on a phone, in line with it from `md` up. */
export function SettingRow({
  name,
  detail,
  children,
}: {
  name: ReactNode;
  detail: string;
  children: ReactNode;
}) {
  return (
    <li
      className="grid grid-cols-2 gap-x-3 gap-y-1.5 p-3 text-[13px] sm:px-5 sm:text-sm md:grid-cols-[minmax(0,1fr)_13rem_13rem] md:items-center"
      style={{ borderTop: `1px solid ${C.line}` }}
    >
      <div className="col-span-2 min-w-0 md:col-span-1">
        <p className="font-semibold break-words" style={{ color: C.ink900 }}>
          {name}
        </p>
        <p className="text-[11px] mt-0.5 sm:text-xs" style={{ color: C.ink600 }}>
          {detail}
        </p>
      </div>
      {children}
    </li>
  );
}

/** One labelled control within a row. */
export function SettingCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    /* a level being edited needs the full width of a phone */
    <div className="min-w-0 has-[form]:col-span-2 md:has-[form]:col-span-1">
      <p className="text-[10px] uppercase tracking-wide" style={{ color: C.ink400 }}>
        {label}
      </p>
      <div className="min-h-11 flex flex-col items-start justify-center lg:min-h-8">{children}</div>
    </div>
  );
}

export function SettingListSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-2.5 px-3 pb-3 sm:px-5 sm:pb-5" aria-busy="true" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}
