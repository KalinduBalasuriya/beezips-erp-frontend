import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Factory, Plus, Trash2 } from "lucide-react";
import {
  batchConsumption,
  isMultiFruit,
  toCreateProductionRequest,
  totalPulpKg,
} from "../../lib/production";
import {
  NOTES_MAX_LENGTH,
  productionSchema,
  validate,
  type FormIssues,
} from "../../lib/schemas";
import { newRowKey, prependRow, type Keyed } from "../../lib/rowKey";
import { getApiErrorMessages, getApiLoadErrorMessage } from "../../lib/api/errors";
import { toISODate } from "../../lib/period";
import { qty as fmtQty } from "../../lib/format";
import { inputStyle, inputClass } from "../../lib/formStyles";
import { C, FONT_BODY, FONT_MONO } from "../../lib/theme";
import { useGetFlavorsQuery } from "../../store/api/flavorsApi";
import {
  useGetPulpsQuery,
  useGetSelectableRawMaterialsQuery,
} from "../../store/api/rawMaterialsApi";
import { useCreateProductionMutation } from "../../store/api/productionsApi";
import Modal from "./Modal";
import Field from "../ui/Field";
import TextInput from "../ui/TextInput";
import Select from "../ui/Select";
import { ErrorState, Skeleton } from "../ui/States";
import FormErrors from "./FormErrors";
import type {
  MaterialRowInput,
  ProductionRowInput,
  PulpRowInput,
} from "../../lib/production";
import type { RawMaterialDto } from "../../lib/api/types";
import { UNIT_LABEL } from "../../lib/rawMaterials";

interface ProductionFormProps {
  onClose: () => void;
  onSaved: () => void;
}

/** A flavor row with its React key (see lib/rowKey.ts). */
type RowInput = Keyed<ProductionRowInput>;

/* a new row starts with no flavor chosen, so the operator picks one rather
   than saving whichever happened to be first in the list */
const emptyRow = (): RowInput => ({
  key: newRowKey(),
  flavorId: "",
  kg: "",
  largeBottles: "",
  smallBottles: "",
  pulps: [],
  materials: [],
});

const emptyPulp = (): PulpRowInput => ({ pulpRawMaterialId: "", kg: "" });

/** Pulp weights keep their decimals, unlike bottle counts. */
const fmtKg = (kg: number) => kg.toLocaleString("en-LK", { maximumFractionDigits: 3 });

/* desktop columns shared by the heading row and every flavor row, so the
   headings sit exactly over their inputs; the last track is the remove button */
const ROW_GRID =
  "sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_2.5rem] sm:gap-2";

/* the quantities each flavor row takes; fruit kg covers both sizes, and is
   left out for a multi-fruit flavor, which lists its pulps instead */
const QUANTITY_FIELDS: {
  key: "kg" | "largeBottles" | "smallBottles";
  caption: string;
  placeholder: string;
  aria: string;
}[] = [
  { key: "kg", caption: "Fruit (kg)", placeholder: "kg", aria: "Fruit used in kg" },
  { key: "largeBottles", caption: "Large bottles", placeholder: "0", aria: "Large bottles produced" },
  { key: "smallBottles", caption: "Small bottles", placeholder: "0", aria: "Small bottles produced" },
];

export default function ProductionForm({
  onClose,
  onSaved,
}: ProductionFormProps) {
  const flavorsQuery = useGetFlavorsQuery();
  const materialsQuery = useGetSelectableRawMaterialsQuery("production");
  /* only multi-fruit flavors need these, so a failure here is reported in the
     pulp section rather than blocking the whole form */
  const pulpsQuery = useGetPulpsQuery();
  const [createProduction, { isLoading: saving }] = useCreateProductionMutation();

  const [rows, setRows] = useState<RowInput[]>(() => [emptyRow()]);
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [notes, setNotes] = useState("");
  /* problems stay hidden until the first save attempt, so a half-typed row
     is not scolded while the user is still filling it in */
  const [issues, setIssues] = useState<FormIssues | null>(null);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const errorsRef = useRef<HTMLDivElement>(null);

  /* the save button is pinned outside the scrolling body, so a rejection could
     otherwise land out of sight */
  useEffect(() => {
    if (serverErrors.length > 0) errorsRef.current?.scrollIntoView({ block: "nearest" });
  }, [serverErrors]);

  const flavors = flavorsQuery.data ?? [];
  const materialOptions = materialsQuery.data ?? [];
  const optionsLoading = flavorsQuery.isLoading || materialsQuery.isLoading;
  const optionsFailed = flavorsQuery.isError || materialsQuery.isError;
  const ready = !optionsLoading && !optionsFailed && flavors.length > 0;

  const materialById = new Map<number, RawMaterialDto>(
    materialOptions.map((m) => [m.id, m]),
  );
  const flavorById = new Map(flavors.map((f) => [String(f.id), f]));
  const pulpOptions = pulpsQuery.data ?? [];
  const pulpById = new Map(pulpOptions.map((p) => [String(p.id), p]));
  const isMultiRow = (row: RowInput) => isMultiFruit(flavorById.get(row.flavorId));

  /* a new flavor goes first, beside the Add button. Row positions shift
     either way, so per-row messages are cleared rather than left on the
     wrong row. */
  const addRow = () => {
    setRows(prependRow(rows, emptyRow()));
    setIssues(null);
  };
  const removeRow = (i: number) => {
    setRows(rows.filter((_, idx) => idx !== i));
    setIssues(null);
  };
  const updateRow = (i: number, patch: Partial<RowInput>) =>
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  /* fruit kg and pulps belong to one flavor type each, so crossing between
     types clears what the new one does not use */
  const changeFlavor = (i: number, flavorId: string) => {
    const multi = isMultiFruit(flavorById.get(flavorId));
    if (multi === isMultiRow(rows[i])) {
      updateRow(i, { flavorId });
      return;
    }
    updateRow(i, { flavorId, kg: "", pulps: multi ? [emptyPulp()] : [] });
    setIssues(null);
  };

  const addPulp = (i: number) =>
    updateRow(i, { pulps: [...rows[i].pulps, emptyPulp()] });
  const removePulp = (i: number, p: number) => {
    updateRow(i, { pulps: rows[i].pulps.filter((_, idx) => idx !== p) });
    setIssues(null);
  };
  const updatePulp = (i: number, p: number, patch: Partial<PulpRowInput>) =>
    updateRow(i, {
      pulps: rows[i].pulps.map((pulp, idx) => (idx === p ? { ...pulp, ...patch } : pulp)),
    });

  const addMaterial = (i: number) =>
    updateRow(i, {
      materials: [
        ...rows[i].materials,
        { rawMaterialId: String(materialOptions[0]?.id ?? ""), quantity: "" },
      ],
    });
  const removeMaterial = (i: number, m: number) =>
    updateRow(i, { materials: rows[i].materials.filter((_, idx) => idx !== m) });
  const updateMaterial = (i: number, m: number, patch: Partial<MaterialRowInput>) =>
    updateRow(i, {
      materials: rows[i].materials.map((mat, idx) =>
        idx === m ? { ...mat, ...patch } : mat,
      ),
    });

  /* one message per line: the first unresolved complaint about any of its
     fields, so a half-filled row shows a single line rather than four. A
     flavor row's own line leaves its materials and pulps to speak for themselves. */
  const firstIssue = (prefix: string, exclude: string[] = []) => {
    const fields = issues?.fields ?? {};
    const key = Object.keys(fields).find(
      (k) =>
        k.startsWith(prefix) && !exclude.some((e) => k.startsWith(e)) && fields[k],
    );
    return key ? fields[key] : undefined;
  };

  const consumption = batchConsumption(rows);

  /* each flavor once: one already on a row is not offered on another */
  const chosen = new Set(rows.map((r) => r.flavorId).filter(Boolean));

  const submit = async () => {
    if (saving) return;
    const result = validate(productionSchema, {
      date,
      rows: rows.map((r) => ({ ...r, kind: isMultiRow(r) ? "multi" : "single" })),
      notes,
    });
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      await createProduction(toCreateProductionRequest(result.data)).unwrap();
      onSaved();
    } catch (error) {
      const apiError = error as Parameters<typeof getApiErrorMessages>[0];
      const messages = getApiErrorMessages(apiError);
      /* a stock conflict (409) explains itself in the problem's title alone */
      const conflict = !!apiError && "status" in apiError && apiError.status === 409;
      setServerErrors(
        conflict ? [getApiLoadErrorMessage(apiError, messages[0])] : messages,
      );
    }
  };

  const retryOptions = () => {
    if (flavorsQuery.isError) flavorsQuery.refetch();
    if (materialsQuery.isError) materialsQuery.refetch();
  };

  return (
    <Modal
      title="Add production"
      subtitle="Record a production batch and consume raw stock"
      icon={Factory}
      onClose={onClose}
      submitLabel="Save production"
      onSubmit={submit}
      submitting={saving}
      submitDisabled={!ready}
    >
      {optionsLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading form">
          <Skeleton className="h-10 w-full max-w-55" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : optionsFailed ? (
        <ErrorState
          message={getApiLoadErrorMessage(flavorsQuery.error ?? materialsQuery.error, "Could not load flavors and materials.")}
          onRetry={retryOptions}
        />
      ) : flavors.length === 0 ? (
        <p
          className="text-[13px]"
          style={{ fontFamily: FONT_BODY, color: C.ink600 }}
        >
          No flavors are set up yet. Add a flavor before recording production.
        </p>
      ) : (
        <>
          <Field label="Date" error={issues?.fields.date}>
            <TextInput
              type="date"
              aria-label="Production date"
              style={{ maxWidth: 220 }}
              max={toISODate(new Date())}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>

          {/* ---------- flavors produced ---------- */}
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-[11px] font-medium sm:text-xs"
              style={{ fontFamily: FONT_BODY, color: C.ink600 }}
            >
              Flavors produced
            </span>
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= flavors.length}
              className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 min-h-8 sm:py-1.5 sm:min-h-9 rounded-md transition-colors hover:bg-black/5 disabled:opacity-40 sm:text-xs"
              style={{
                fontFamily: FONT_BODY,
                color: C.brandInk,
                border: `1px solid ${C.line}`,
              }}
            >
              <Plus size={13} aria-hidden /> Add flavor
            </button>
          </div>

          {/* desktop column headings; on a phone each field carries its own caption */}
          <div
            className={`hidden ${ROW_GRID} mb-1 px-3 text-[10px] uppercase tracking-wide sm:grid`}
            style={{ fontFamily: FONT_BODY, color: C.ink400 }}
            aria-hidden
          >
            <span>Flavor</span>
            {QUANTITY_FIELDS.map((f) => (
              <span key={f.key} className="truncate">
                {/* no fruit heading over a column every row leaves empty */}
                {f.key === "kg" && rows.every(isMultiRow) ? "" : f.caption}
              </span>
            ))}
          </div>

          <div className="space-y-3 mb-4 sm:space-y-2 sm:mb-5">
            {rows.map((row, i) => {
              const error = firstIssue(`rows.${i}.`, [
                `rows.${i}.materials.`,
                `rows.${i}.pulps.`,
              ]);
              const flavor = flavorById.get(row.flavorId);
              const multi = isMultiFruit(flavor);
              const chosenPulps = new Set(row.pulps.map((p) => p.pulpRawMaterialId));
              return (
                <div
                  key={row.key}
                  className="rounded-lg p-2.5 sm:p-3"
                  style={{ border: `1px solid ${C.line}` }}
                >
                  {/* on a phone the flavor select and remove button share the top
                      line, with kg / large / small on the line below; from sm up
                      the quantities join the main grid as one line */}
                  <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 ${ROW_GRID} sm:items-center`}>
                    {/* a blend has no fruit kg, so its name takes that column too and
                        the bottles stay under their headings */}
                    <div className={`min-w-0 ${multi ? "sm:col-span-2" : ""}`}>
                      <Select
                        value={row.flavorId}
                        onChange={(e) => changeFlavor(i, e.target.value)}
                        aria-label={`Flavor for row ${i + 1}`}
                      >
                        <option value="" disabled>
                          Choose flavor
                        </option>
                        {flavors.map((f) => (
                          <option
                            key={f.id}
                            value={f.id}
                            disabled={chosen.has(String(f.id)) && row.flavorId !== String(f.id)}
                          >
                            {/* an option holds plain text only, so the tag is text */}
                            {isMultiFruit(f) ? `${f.name} · Blend` : f.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      disabled={rows.length === 1}
                      className="flex items-center justify-center h-11 w-11 shrink-0 rounded-md transition-colors hover:bg-black/5 disabled:opacity-30 sm:order-last sm:h-10 sm:w-10"
                      aria-label={`Remove flavor row ${i + 1}`}
                    >
                      <Trash2 size={15} color={C.danger} />
                    </button>
                    <div
                      className={`col-span-2 grid gap-2 sm:contents ${multi ? "grid-cols-2" : "grid-cols-3"}`}
                    >
                      {QUANTITY_FIELDS.filter((f) => !(multi && f.key === "kg")).map((f) => (
                        <label key={f.key} className="block min-w-0">
                          <span
                            className="block text-[10px] uppercase tracking-wide mb-0.5 sm:hidden"
                            style={{ fontFamily: FONT_BODY, color: C.ink400 }}
                          >
                            {f.caption}
                          </span>
                          <TextInput
                            type="number"
                            min="0"
                            inputMode={f.key === "kg" ? "decimal" : "numeric"}
                            placeholder={f.placeholder}
                            aria-label={`${f.aria} for row ${i + 1}`}
                            value={row[f.key]}
                            onChange={(e) => updateRow(i, { [f.key]: e.target.value })}
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {!multi && flavor?.pulpName && (
                    <p
                      className="text-[11px] mt-1"
                      style={{ fontFamily: FONT_BODY, color: C.ink400 }}
                    >
                      Uses {flavor.pulpName}
                    </p>
                  )}

                  {error && (
                    <p
                      className="text-[11px] mt-0.5"
                      style={{ fontFamily: FONT_BODY, color: C.danger }}
                    >
                      {error}
                    </p>
                  )}

                  {/* ---------- the pulps blended into a multi-fruit flavor ---------- */}
                  {multi && (
                    <div
                      className="mt-2.5 rounded-lg p-2.5"
                      style={{ background: C.surface, border: `1px solid ${C.line}` }}
                      role="group"
                      aria-label={`Pulps used for flavor row ${i + 1}`}
                    >
                      <p
                        className="text-[11px] font-medium mb-1.5 sm:text-xs"
                        style={{ fontFamily: FONT_BODY, color: C.ink600 }}
                      >
                        Pulps used
                      </p>

                      {pulpsQuery.isLoading ? (
                        <Skeleton className="h-10 w-full" />
                      ) : !pulpsQuery.data ? (
                        <ErrorState
                          message={getApiLoadErrorMessage(pulpsQuery.error, "Could not load pulps.")}
                          onRetry={() => pulpsQuery.refetch()}
                        />
                      ) : pulpOptions.length === 0 ? (
                        <p
                          className="text-[11px]"
                          style={{ fontFamily: FONT_BODY, color: C.ink600 }}
                        >
                          No pulps are set up yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {row.pulps.map((p, j) => {
                            const pulp = pulpById.get(p.pulpRawMaterialId);
                            const pulpError = firstIssue(`rows.${i}.pulps.${j}.`);
                            return (
                              <div key={j}>
                                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto]">
                                  <div className="col-span-2 min-w-0 sm:col-span-1">
                                    <Select
                                      value={p.pulpRawMaterialId}
                                      onChange={(e) =>
                                        updatePulp(i, j, { pulpRawMaterialId: e.target.value })
                                      }
                                      aria-label={`Pulp ${j + 1} for flavor row ${i + 1}`}
                                    >
                                      <option value="" disabled>
                                        Choose pulp
                                      </option>
                                      {pulpOptions.map((opt) => (
                                        <option
                                          key={opt.id}
                                          value={opt.id}
                                          disabled={
                                            chosenPulps.has(String(opt.id)) &&
                                            p.pulpRawMaterialId !== String(opt.id)
                                          }
                                        >
                                          {opt.name} · {fmtKg(opt.inStockKg)} kg in stock
                                        </option>
                                      ))}
                                    </Select>
                                  </div>
                                  <TextInput
                                    type="number"
                                    min="0"
                                    inputMode="decimal"
                                    placeholder="kg"
                                    aria-label={`Kg of pulp ${j + 1} for flavor row ${i + 1}`}
                                    value={p.kg}
                                    onChange={(e) => updatePulp(i, j, { kg: e.target.value })}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removePulp(i, j)}
                                    disabled={row.pulps.length === 1}
                                    className="flex items-center justify-center h-11 w-11 shrink-0 rounded-md transition-colors hover:bg-black/5 disabled:opacity-30 sm:h-10 sm:w-10"
                                    aria-label={`Remove pulp ${j + 1} from flavor row ${i + 1}`}
                                  >
                                    <Trash2 size={15} color={C.danger} />
                                  </button>
                                </div>

                                {/* a warning only: the API has the final say on stock */}
                                {pulp && Number(p.kg) > pulp.inStockKg && (
                                  <p
                                    className="flex items-center gap-1 text-[11px] mt-0.5"
                                    style={{ fontFamily: FONT_BODY, color: C.brandInk }}
                                  >
                                    <AlertTriangle size={12} aria-hidden /> Only{" "}
                                    {fmtKg(pulp.inStockKg)} kg in stock
                                  </p>
                                )}
                                {pulpError && (
                                  <p
                                    className="text-[11px] mt-0.5"
                                    style={{ fontFamily: FONT_BODY, color: C.danger }}
                                  >
                                    {pulpError}
                                  </p>
                                )}
                              </div>
                            );
                          })}

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => addPulp(i)}
                              disabled={row.pulps.length >= pulpOptions.length}
                              className="flex items-center gap-1 text-[11px] font-medium px-2 min-h-8 rounded-md transition-colors hover:bg-black/5 disabled:opacity-40 sm:text-xs"
                              style={{ fontFamily: FONT_BODY, color: C.brandInk }}
                            >
                              <Plus size={13} aria-hidden /> Add pulp
                            </button>
                            <span
                              className="text-[11px] font-medium sm:text-xs"
                              style={{ fontFamily: FONT_BODY, color: C.ink700 }}
                            >
                              Total pulp: {fmtKg(totalPulpKg(row.pulps))} kg
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ---------- this flavor's other raw materials (spec §48.6) ----------
                      Each flavor is saved as its own production, so what it
                      consumed beyond fruit and packaging is recorded against it. */}
                  <div className="mt-2.5 space-y-2">
                    {row.materials.map((m, j) => {
                      const material = materialById.get(Number(m.rawMaterialId));
                      const materialError = firstIssue(`rows.${i}.materials.${j}.`);
                      return (
                        <div key={j}>
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto]">
                            <div className="col-span-2 min-w-0 sm:col-span-1">
                              <Select
                                value={m.rawMaterialId}
                                onChange={(e) =>
                                  updateMaterial(i, j, { rawMaterialId: e.target.value })
                                }
                                aria-label={`Raw material ${j + 1} for flavor row ${i + 1}`}
                              >
                                {materialOptions.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name} ({UNIT_LABEL[opt.unit]})
                                  </option>
                                ))}
                              </Select>
                            </div>
                            <TextInput
                              type="number"
                              min="0"
                              inputMode="decimal"
                              placeholder={
                                material ? `Qty (${UNIT_LABEL[material.unit]})` : "Quantity"
                              }
                              aria-label={`Quantity of raw material ${j + 1} for flavor row ${i + 1}`}
                              value={m.quantity}
                              onChange={(e) =>
                                updateMaterial(i, j, { quantity: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              onClick={() => removeMaterial(i, j)}
                              className="flex items-center justify-center h-11 w-11 shrink-0 rounded-md transition-colors hover:bg-black/5 sm:h-10 sm:w-10"
                              aria-label={`Remove raw material ${j + 1} from flavor row ${i + 1}`}
                            >
                              <Trash2 size={15} color={C.danger} />
                            </button>
                          </div>

                          {materialError && (
                            <p
                              className="text-[11px] mt-0.5"
                              style={{ fontFamily: FONT_BODY, color: C.danger }}
                            >
                              {materialError}
                            </p>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => addMaterial(i)}
                      disabled={materialOptions.length === 0}
                      className="flex items-center gap-1 text-[11px] font-medium px-2 min-h-8 rounded-md transition-colors hover:bg-black/5 disabled:opacity-40 sm:text-xs"
                      style={{ fontFamily: FONT_BODY, color: C.brandInk }}
                    >
                      <Plus size={13} aria-hidden /> Add raw material
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p
            className="text-[11px] -mt-2 mb-4"
            style={{ fontFamily: FONT_BODY, color: C.ink400 }}
          >
            Fruit, empty bottles, lids and labels are counted automatically. Add
            sugar, citric acid or any other consumable each flavor used.
          </p>

          {/* ---------- what the batch consumes automatically ----------
              Empty bottles, lids and labels are one per bottle, so none of them is
              an input. This block is the running total across every flavor row and
              updates as the rows are typed. */}
          <div
            className="rounded-lg px-3 py-2.5 mb-4 sm:px-4 sm:py-3 sm:mb-5"
            style={{ background: C.surface, border: `1px solid ${C.line}` }}
          >
            <p
              className="text-[11px] font-medium mb-1.5 sm:text-xs"
              style={{ fontFamily: FONT_BODY, color: C.ink600 }}
            >
              Used materials
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
              {[
                { label: "Bottles (Large)", value: consumption.largeBottles },
                { label: "Bottles (Small)", value: consumption.smallBottles },
                { label: "Lids", value: consumption.lids },
                { label: "Labels", value: consumption.labels },
              ].map(({ label, value }) => (
                <div key={label}>
                  <dt
                    className="text-[10px] uppercase tracking-wide"
                    style={{ color: C.ink400 }}
                  >
                    {label}
                  </dt>
                  <dd
                    className="text-[13px] font-semibold"
                    style={{ fontFamily: FONT_MONO, color: C.ink900 }}
                  >
                    {fmtQty(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* ---------- batch total ---------- */}
          <div
            className="rounded-lg px-3 py-2.5 mb-3 flex items-center justify-between sm:px-4 sm:py-3 sm:mb-4"
            style={{ background: C.surface, border: `1px solid ${C.line}` }}
          >
            <span
              className="text-[11px] font-medium sm:text-xs"
              style={{ fontFamily: FONT_BODY, color: C.ink600 }}
            >
              Total bottles produced
            </span>
            <span
              className="text-[15px] font-semibold sm:text-base"
              style={{ fontFamily: FONT_MONO, color: C.ink900 }}
            >
              {fmtQty(consumption.totalBottles)}
            </span>
          </div>

          <Field label="Batch notes (optional)" error={issues?.fields.notes}>
            <textarea
              rows={2}
              maxLength={NOTES_MAX_LENGTH}
              className={inputClass}
              style={inputStyle}
              placeholder="Machine downtime, wastage, etc."
              aria-label="Batch notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>

          {/* ---------- batch-wide problems, from the form or from the API ----------
              Last in the body, so they sit right above the save button. */}
          <div ref={errorsRef}>
            <FormErrors
              messages={[...(issues?.form ?? []), ...serverErrors]}
              title="This batch cannot be saved"
            />
          </div>
        </>
      )}
    </Modal>
  );
}
