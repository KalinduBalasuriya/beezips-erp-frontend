import { useEffect, useRef, useState } from "react";
import { PackagePlus } from "lucide-react";
import { rawMaterialSchema, validate, type FormIssues } from "../../lib/schemas";
import {
  defaultPulpName,
  RAW_MATERIAL_UNITS,
  toCreateRawMaterialRequest,
  UNIT_LABEL,
} from "../../lib/rawMaterials";
import { RAW_MATERIAL_CATEGORIES } from "../../lib/inventory";
import { getApiErrorMessages } from "../../lib/api/errors";
import { C, FONT_BODY } from "../../lib/theme";
import { useCreateRawMaterialMutation } from "../../store/api/rawMaterialsApi";
import type { CreateRawMaterialResponse, RawMaterialCategory } from "../../lib/api/types";
import Modal from "./Modal";
import Field from "../ui/Field";
import TextInput from "../ui/TextInput";
import Select from "../ui/Select";
import FormErrors from "./FormErrors";

interface RawMaterialFormProps {
  onClose: () => void;
  /** receives what was created, to confirm it or select it */
  onSaved: (created: CreateRawMaterialResponse) => void;
  /** the category to start on; none is chosen when left out */
  initialCategory?: RawMaterialCategory;
  /** when given, a note offers the Add flavor form instead */
  onAddFlavor?: () => void;
}

interface RawMaterialValues {
  name: string;
  category: string;
  unit: string;
  reorderLevel: string;
  /** null while it still follows the fruit's name */
  pulpName: string | null;
  pulpReorderLevel: string;
}

/** Adds a raw material. A fruit is always weighed in kg and brings its pulp
 *  with it, since pulp is what production uses. */
export default function RawMaterialForm({
  onClose,
  onSaved,
  initialCategory,
  onAddFlavor,
}: RawMaterialFormProps) {
  const [createRawMaterial, { isLoading: saving }] = useCreateRawMaterialMutation();

  const [values, setValues] = useState<RawMaterialValues>({
    name: "",
    category: initialCategory ?? "",
    unit: "",
    reorderLevel: "",
    pulpName: null,
    pulpReorderLevel: "",
  });
  /* hidden until the first save attempt, so a half-typed form isn't scolded */
  const [issues, setIssues] = useState<FormIssues | null>(null);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const errorsRef = useRef<HTMLDivElement>(null);

  /* the save button is pinned outside the scrolling body, so a rejection could
     otherwise land out of sight */
  useEffect(() => {
    if (serverErrors.length > 0) errorsRef.current?.scrollIntoView({ block: "nearest" });
  }, [serverErrors]);

  const isFruit = values.category === "Fruits";
  const unit = isFruit ? "Kg" : values.unit;
  const pulpName = values.pulpName ?? defaultPulpName(values.name);

  const set = <K extends keyof RawMaterialValues>(key: K, value: RawMaterialValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setIssues((i) => (i ? { ...i, fields: { ...i.fields, [key]: "" } } : i));
  };
  const errorFor = (key: keyof RawMaterialValues) => issues?.fields[key] || undefined;

  const submit = async () => {
    if (saving) return;
    const result = validate(rawMaterialSchema, {
      ...values,
      unit,
      /* left over from a fruit, these must not hold back another category */
      pulpName: isFruit ? pulpName : "",
      pulpReorderLevel: isFruit ? values.pulpReorderLevel : "",
    });
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      onSaved(await createRawMaterial(toCreateRawMaterialRequest(result.data)).unwrap());
    } catch (error) {
      setServerErrors(
        getApiErrorMessages(error as Parameters<typeof getApiErrorMessages>[0]),
      );
    }
  };

  const levelField = (key: "reorderLevel" | "pulpReorderLevel", label: string) => (
    <Field label={label} error={errorFor(key)}>
      <TextInput
        type="number"
        min="0"
        step="any"
        inputMode="decimal"
        placeholder="Optional"
        aria-label={label}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
      />
    </Field>
  );

  const unitLabel = RAW_MATERIAL_UNITS.find((u) => u === unit);

  return (
    <Modal
      title="Add raw material"
      subtitle="Set up something you buy and use up"
      icon={PackagePlus}
      onClose={onClose}
      submitLabel="Save raw material"
      onSubmit={submit}
      submitting={saving}
    >
      {onAddFlavor && (
        <p
          className="text-[11px] mb-2 sm:text-xs"
          style={{ fontFamily: FONT_BODY, color: C.ink600 }}
        >
          To add a new juice flavor, use{" "}
          <button
            type="button"
            onClick={onAddFlavor}
            /* a save in flight would close the flavor form when it finished */
            disabled={saving}
            className="inline-flex items-center min-h-8 font-semibold underline underline-offset-2 disabled:opacity-60"
            style={{ color: C.ink900 }}
          >
            Add flavor
          </button>
          .
        </p>
      )}

      <Field label="Name" error={errorFor("name")}>
        <TextInput
          aria-label="Raw material name"
          placeholder="e.g. Honey"
          autoComplete="off"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
        <Field label="Category" error={errorFor("category")}>
          <Select
            aria-label="Category"
            value={values.category}
            onChange={(e) => set("category", e.target.value)}
          >
            <option value="" disabled>
              Choose category
            </option>
            {RAW_MATERIAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Unit"
          error={errorFor("unit")}
          hint={isFruit ? "Fruits are always measured in kg." : undefined}
        >
          <Select
            aria-label="Unit"
            value={unit}
            disabled={isFruit}
            onChange={(e) => set("unit", e.target.value)}
          >
            <option value="" disabled>
              Choose unit
            </option>
            {RAW_MATERIAL_UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABEL[u]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {levelField(
        "reorderLevel",
        unitLabel ? `Reorder level (${UNIT_LABEL[unitLabel]})` : "Reorder level",
      )}

      {isFruit && (
        <div
          className="rounded-lg px-3 pt-3 mb-3 sm:px-4 sm:pt-4 sm:mb-4"
          style={{ border: `1px solid ${C.line}` }}
        >
          <p
            className="text-[11px] mb-3 sm:text-xs"
            style={{ fontFamily: FONT_BODY, color: C.ink600 }}
          >
            The pulp is created automatically. Record a pulp extraction before using it in
            production.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Field label="Pulp name" error={errorFor("pulpName")}>
              <TextInput
                aria-label="Pulp name"
                placeholder="e.g. Mango pulp"
                autoComplete="off"
                value={pulpName}
                onChange={(e) => set("pulpName", e.target.value)}
                /* left empty, it goes back to following the fruit's name */
                onBlurCapture={() => {
                  if (!values.pulpName?.trim()) set("pulpName", null);
                }}
              />
            </Field>
            {levelField("pulpReorderLevel", "Pulp reorder level (kg)")}
          </div>
        </div>
      )}

      <div ref={errorsRef}>
        <FormErrors
          messages={[...(issues?.form ?? []), ...serverErrors]}
          title="This raw material cannot be saved"
        />
      </div>
    </Modal>
  );
}
