import { useEffect, useRef, useState, type ReactNode } from "react";
import { Citrus } from "lucide-react";
import { flavorSchema, validate, type FormIssues } from "../../lib/schemas";
import { defaultFruitNames, toCreateFlavorRequest, unusedFruits } from "../../lib/flavor";
import { getApiErrorMessages, getApiLoadErrorMessage } from "../../lib/api/errors";
import { C, FONT_BODY } from "../../lib/theme";
import { useCreateFlavorMutation, useGetFlavorsQuery } from "../../store/api/flavorsApi";
import { useGetInventoryQuery } from "../../store/api/inventoryApi";
import Modal from "./Modal";
import Field from "../ui/Field";
import TextInput from "../ui/TextInput";
import Select from "../ui/Select";
import SegmentedToggle from "../ui/SegmentedToggle";
import { ErrorState, Skeleton } from "../ui/States";
import FormErrors from "./FormErrors";

interface FlavorFormProps {
  onClose: () => void;
  /** receives the name that was saved, for the confirmation message */
  onSaved: (name: string) => void;
}

interface FlavorValues {
  name: string;
  /** null while the name still follows the flavor's */
  fruitName: string | null;
  pulpName: string | null;
  fruitReorderLevel: string;
  pulpReorderLevel: string;
  fruitId: string;
  smallReorderLevel: string;
  largeReorderLevel: string;
}

type LevelKey =
  | "fruitReorderLevel"
  | "pulpReorderLevel"
  | "smallReorderLevel"
  | "largeReorderLevel";

function HelpText({ children }: { children: ReactNode }) {
  return (
    <p
      className="text-[11px] mb-3 sm:text-xs sm:mb-4"
      style={{ fontFamily: FONT_BODY, color: C.ink600 }}
    >
      {children}
    </p>
  );
}

/** Adds a flavor: a single fruit, which brings its fruit and pulp with it or
 *  takes over a fruit already in stock, or a blend whose pulps are chosen at
 *  each production. */
export default function FlavorForm({ onClose, onSaved }: FlavorFormProps) {
  const [createFlavor, { isLoading: saving }] = useCreateFlavorMutation();

  const [type, setType] = useState<"single" | "multi">("single");
  const [source, setSource] = useState<"newFruit" | "existingFruit">("newFruit");
  const [values, setValues] = useState<FlavorValues>({
    name: "",
    fruitName: null,
    pulpName: null,
    fruitReorderLevel: "",
    pulpReorderLevel: "",
    fruitId: "",
    smallReorderLevel: "",
    largeReorderLevel: "",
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

  const kind = type === "multi" ? "multi" : source;

  /* only the existing-fruit choice needs these lists */
  const skip = kind !== "existingFruit";
  const inventoryQuery = useGetInventoryQuery(undefined, { skip });
  const flavorsQuery = useGetFlavorsQuery(undefined, { skip });
  const fruits =
    inventoryQuery.data && flavorsQuery.data
      ? unusedFruits(inventoryQuery.data, flavorsQuery.data)
      : null;
  const retryFruits = () => {
    if (inventoryQuery.isError) inventoryQuery.refetch();
    if (flavorsQuery.isError) flavorsQuery.refetch();
  };

  const defaults = defaultFruitNames(values.name);
  const fruitName = values.fruitName ?? defaults.fruit;
  const pulpName = values.pulpName ?? defaults.pulp;

  const set = <K extends keyof FlavorValues>(key: K, value: FlavorValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setIssues((i) => (i ? { ...i, fields: { ...i.fields, [key]: "" } } : i));
  };
  /* a name left empty goes back to following the flavor's */
  const resetIfBlank = (key: "fruitName" | "pulpName") => {
    if (!values[key]?.trim()) set(key, null);
  };
  const errorFor = (key: keyof FlavorValues) => issues?.fields[key] || undefined;

  const submit = async () => {
    if (saving) return;
    const result = validate(flavorSchema, { ...values, kind, fruitName, pulpName });
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      const request = toCreateFlavorRequest(result.data);
      await createFlavor(request).unwrap();
      onSaved(request.name);
    } catch (error) {
      setServerErrors(
        getApiErrorMessages(error as Parameters<typeof getApiErrorMessages>[0]),
      );
    }
  };

  const levelField = (key: LevelKey, label: string, aria: string, whole = false) => (
    <Field label={label} error={errorFor(key)}>
      <TextInput
        type="number"
        min="0"
        step={whole ? "1" : "any"}
        inputMode={whole ? "numeric" : "decimal"}
        placeholder="Optional"
        aria-label={aria}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
      />
    </Field>
  );

  return (
    <Modal
      title="Add flavor"
      subtitle="Set up a flavor to produce and sell"
      icon={Citrus}
      onClose={onClose}
      submitLabel="Save flavor"
      onSubmit={submit}
      submitting={saving}
      submitDisabled={kind === "existingFruit" && !fruits?.length}
    >
      <Field label="Flavor name" error={errorFor("name")}>
        <TextInput
          aria-label="Flavor name"
          placeholder="e.g. Mango"
          autoComplete="off"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>

      <SegmentedToggle
        className="mb-3 sm:mb-4"
        ariaLabel="Flavor type"
        options={[
          { value: "single", label: "Single fruit" },
          { value: "multi", label: "Multi fruit (blend)" },
        ]}
        value={type}
        onChange={(v) => {
          setType(v);
          setIssues(null);
        }}
      />

      {type === "multi" ? (
        <HelpText>You&apos;ll choose the pulps used each time you record a production.</HelpText>
      ) : (
        <div
          className="rounded-lg px-3 pt-3 mb-3 sm:px-4 sm:pt-4 sm:mb-4"
          style={{ border: `1px solid ${C.line}` }}
        >
          <SegmentedToggle
            className="mb-2"
            ariaLabel="Fruit"
            options={[
              { value: "newFruit", label: "New fruit" },
              { value: "existingFruit", label: "Existing fruit" },
            ]}
            value={source}
            onChange={(v) => {
              setSource(v);
              setIssues(null);
            }}
          />

          {source === "newFruit" ? (
            <>
              <HelpText>Creates the fruit, its pulp and the flavor together.</HelpText>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                <Field label="Fruit name" error={errorFor("fruitName")}>
                  <TextInput
                    aria-label="Fruit name"
                    placeholder="e.g. Mango fruit"
                    autoComplete="off"
                    value={fruitName}
                    onChange={(e) => set("fruitName", e.target.value)}
                    onBlurCapture={() => resetIfBlank("fruitName")}
                  />
                </Field>
                <Field label="Pulp name" error={errorFor("pulpName")}>
                  <TextInput
                    aria-label="Pulp name"
                    placeholder="e.g. Mango pulp"
                    autoComplete="off"
                    value={pulpName}
                    onChange={(e) => set("pulpName", e.target.value)}
                    onBlurCapture={() => resetIfBlank("pulpName")}
                  />
                </Field>
                {levelField("fruitReorderLevel", "Fruit reorder level (kg)", "Fruit reorder level in kg")}
                {levelField("pulpReorderLevel", "Pulp reorder level (kg)", "Pulp reorder level in kg")}
              </div>
            </>
          ) : (
            <>
              <HelpText>Uses this fruit&apos;s pulp.</HelpText>
              {fruits === null ? (
                inventoryQuery.isError || flavorsQuery.isError ? (
                  <ErrorState message={getApiLoadErrorMessage(inventoryQuery.error ?? flavorsQuery.error, "Could not load fruits.")} onRetry={retryFruits} />
                ) : (
                  <Skeleton className="h-10 w-full mb-3 sm:mb-4" />
                )
              ) : fruits.length === 0 ? (
                <HelpText>
                  Every fruit already has its own flavor. Choose &ldquo;New fruit&rdquo; to add
                  another.
                </HelpText>
              ) : (
                <Field label="Fruit" error={errorFor("fruitId")}>
                  <Select
                    aria-label="Existing fruit"
                    value={values.fruitId}
                    onChange={(e) => set("fruitId", e.target.value)}
                  >
                    <option value="" disabled>
                      Choose fruit
                    </option>
                    {fruits.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
        {levelField("smallReorderLevel", "Small reorder level (bottles)", "Small bottles reorder level", true)}
        {levelField("largeReorderLevel", "Large reorder level (bottles)", "Large bottles reorder level", true)}
      </div>

      <div ref={errorsRef}>
        <FormErrors
          messages={[...(issues?.form ?? []), ...serverErrors]}
          title="This flavor cannot be saved"
        />
      </div>
    </Modal>
  );
}
