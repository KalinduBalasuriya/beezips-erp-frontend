"use client";

import type { LucideIcon } from "lucide-react";
import { ShoppingCart, Blender, Factory, Truck, Receipt, HandCoins } from "lucide-react";
import { C, FONT_BODY } from "../../lib/theme";
import { useModals } from "../layout/AppShell";
import type { ModalType } from "../../lib/types";
import QuickAction from "../ui/QuickAction";

interface Action {
  form: Exclude<ModalType, null>;
  icon: LucideIcon;
  label: string;
  sub: string;
}

/* in the order the work happens — buy, pulp, produce, then sell */
const ACTIONS: Action[] = [
  { form: "purchase", icon: ShoppingCart, label: "Add purchase", sub: "Log raw material stock" },
  { form: "pulpExtraction", icon: Blender, label: "Extract pulp", sub: "Turn raw fruit into pulp" },
  { form: "production", icon: Factory, label: "Add production", sub: "Log a production batch" },
  { form: "issue", icon: Truck, label: "Issue stock", sub: "Send bottles to a distributor" },
  { form: "expense", icon: Receipt, label: "Add expense", sub: "Log an operating cost" },
  { form: "income", icon: HandCoins, label: "Add income", sub: "Record distributor payment" },
];

/** Opens the shared forms; each user sees only the ones they may use. */
export default function QuickActionsRow() {
  const { open, canOpen } = useModals();
  const actions = ACTIONS.filter((action) => canOpen(action.form));
  if (actions.length === 0) return null;

  return (
    <>
      <p
        className="text-[11px] font-semibold uppercase tracking-wide mb-2 sm:text-xs sm:mb-3"
        style={{ fontFamily: FONT_BODY, color: C.ink600 }}
      >
        Quick actions
      </p>
      {/* two per row on a phone, three per row from `lg` up */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 mb-5 sm:mb-8">
        {actions.map(({ form, icon, label, sub }) => (
          <QuickAction key={form} icon={icon} label={label} sub={sub} onClick={() => open(form)} />
        ))}
      </div>
    </>
  );
}
