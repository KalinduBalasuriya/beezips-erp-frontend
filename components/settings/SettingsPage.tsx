"use client";

import { useState, type ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import { Check, ChevronDown, Citrus, Package, Pencil, Plus, Settings } from "lucide-react";
import { usePermissions } from "../../lib/auth/permissions";
import { C, FONT_BODY, FONT_HEAD } from "../../lib/theme";
import type { ModalType } from "../../lib/types";
import { useModals } from "../layout/AppShell";
import PageHeader from "../ui/PageHeader";
import FlavorList from "./FlavorList";
import RawMaterialList from "./RawMaterialList";

interface SettingGroup {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  /** the description for a user who can look but not edit */
  readOnlyDescription: string;
  addLabel: string;
  /** the shared form the add button opens */
  addForm: Exclude<ModalType, null>;
  editLabel: string;
  /** what the edit button reveals; loads its data only once shown */
  List: ComponentType;
}

/** The groups on the page, in order. A new kind of setting is one more entry. */
const GROUPS: SettingGroup[] = [
  {
    id: "flavors",
    icon: Citrus,
    title: "Flavor settings",
    description: "Add flavors and set their bottle reorder levels",
    readOnlyDescription: "Flavors and their bottle reorder levels",
    addLabel: "Add new flavor",
    addForm: "flavor",
    editLabel: "Edit flavors",
    List: FlavorList,
  },
  {
    id: "raw-materials",
    icon: Package,
    title: "Raw material settings",
    description: "Add raw materials and set their categories and reorder levels",
    readOnlyDescription: "Raw materials, their categories and reorder levels",
    addLabel: "Add new raw material",
    addForm: "rawMaterial",
    editLabel: "Edit raw materials",
    List: RawMaterialList,
  },
];

const actionClass =
  "flex items-center justify-center gap-2 rounded-lg px-4 py-1 min-h-8 sm:py-2 sm:min-h-11 text-[13px] sm:text-sm font-semibold shrink-0 transition-transform active:scale-[0.98]";

/** The two actions of an open group, and its list while it is being edited.
 *  Closing the group unmounts this, so it reopens on just the actions. */
function GroupBody({ addLabel, addForm, editLabel, List }: SettingGroup) {
  const { open } = useModals();
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div
        className="flex flex-wrap gap-2 p-3 sm:px-5 sm:py-4"
        style={{ borderTop: `1px solid ${C.line}` }}
      >
        <button
          type="button"
          onClick={() => open(addForm)}
          className={actionClass}
          style={{ color: C.ink900, background: C.brand }}
        >
          <Plus size={15} aria-hidden /> {addLabel}
        </button>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-expanded={editing}
          className={actionClass}
          style={{ color: C.ink700, background: C.card, border: `1px solid ${C.line}` }}
        >
          {editing ? <Check size={15} aria-hidden /> : <Pencil size={14} aria-hidden />}
          {editing ? "Done editing" : editLabel}
        </button>
      </div>
      {editing && <List />}
    </>
  );
}

/** Everything staff can customize, grouped in one place. The same forms and
 *  controls also appear on the pages where they are used day to day. */
export default function SettingsPage() {
  const { canEditProduction } = usePermissions();
  /* one group at a time, all closed to begin with, so the page stays short */
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-7">
      <PageHeader
        icon={Settings}
        title="Settings"
        subtitle={canEditProduction ? "Choose what you want to customize" : "Choose what you want to see"}
      />

      <div className="space-y-2.5 sm:space-y-3">
        {GROUPS.map((group) => {
          const expanded = openId === group.id;
          const bodyId = `settings-${group.id}`;
          return (
            <section
              key={group.id}
              className="rounded-xl sm:rounded-2xl"
              style={{ background: C.card, border: `1px solid ${C.line}`, fontFamily: FONT_BODY }}
            >
              <h2>
                <button
                  type="button"
                  onClick={() => setOpenId(expanded ? null : group.id)}
                  aria-expanded={expanded}
                  aria-controls={expanded ? bodyId : undefined}
                  className="w-full flex items-center gap-3 p-3 min-h-11 text-left sm:px-5 sm:py-4"
                >
                  <group.icon size={18} color={C.brandInk} className="shrink-0" aria-hidden />
                  <span className="flex-1 min-w-0">
                    <span
                      className="block text-[15px] font-semibold sm:text-base"
                      style={{ fontFamily: FONT_HEAD, color: C.ink900 }}
                    >
                      {group.title}
                    </span>
                    <span className="block text-xs mt-0.5" style={{ color: C.ink600 }}>
                      {canEditProduction ? group.description : group.readOnlyDescription}
                    </span>
                  </span>
                  <ChevronDown
                    size={17}
                    color={C.ink400}
                    className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
              </h2>
              {expanded && (
                <div id={bodyId}>
                  {canEditProduction ? <GroupBody {...group} /> : <group.List />}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
