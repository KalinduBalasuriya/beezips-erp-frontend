import { useState } from "react";
import { UserPlus } from "lucide-react";
import {
  PASSWORD_RULES,
  userSchema,
  validate,
  type FormIssues,
  type UserInput,
} from "../../lib/schemas";
import { getApiErrorMessages } from "../../lib/api/errors";
import { DEFAULT_USER_ROLE, USER_ROLES, type UserRole } from "../../lib/auth/roles";
import { C, FONT_BODY } from "../../lib/theme";
import { useCreateUserMutation } from "../../store/api/usersApi";
import Modal from "./Modal";
import Field from "../ui/Field";
import PasswordInput from "../ui/PasswordInput";
import Select from "../ui/Select";
import TextInput from "../ui/TextInput";
import FormErrors from "./FormErrors";

interface UserFormProps {
  onClose: () => void;
  /** receives the name that was saved, for the confirmation message */
  onSaved: (name: string) => void;
}

/** Creates a login for someone, with a first password the Owner hands over. */
export default function UserForm({ onClose, onSaved }: UserFormProps) {
  const [createUser, { isLoading: saving }] = useCreateUserMutation();

  const [values, setValues] = useState<UserInput>({
    fullName: "",
    email: "",
    role: DEFAULT_USER_ROLE,
    password: "",
  });
  /* hidden until the first save attempt, so a half-typed form isn't scolded */
  const [issues, setIssues] = useState<FormIssues | null>(null);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setIssues((i) => (i ? { ...i, fields: { ...i.fields, [key]: "" } } : i));
  };
  const errorFor = (key: keyof UserInput) => issues?.fields[key] || undefined;

  const submit = async () => {
    if (saving) return;
    const result = validate(userSchema, values);
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      await createUser(result.data).unwrap();
      onSaved(result.data.fullName);
    } catch (error) {
      setServerErrors(
        getApiErrorMessages(error as Parameters<typeof getApiErrorMessages>[0], {
          useTitle: true,
        }),
      );
    }
  };

  return (
    <Modal
      title="New user"
      subtitle="Create a login for someone on your team"
      icon={UserPlus}
      onClose={onClose}
      submitLabel="Create user"
      onSubmit={submit}
      submitting={saving}
    >
      <FormErrors
        messages={[...(issues?.form ?? []), ...serverErrors]}
        title="This user cannot be created"
      />

      <Field label="Full name" error={errorFor("fullName")}>
        <TextInput
          aria-label="Full name"
          placeholder="e.g. Nimal Perera"
          autoComplete="off"
          value={values.fullName}
          onChange={(e) => set("fullName", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
        <Field label="Email" error={errorFor("email")}>
          <TextInput
            type="email"
            aria-label="Email"
            placeholder="name@example.com"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </Field>
        <Field label="Role" error={errorFor("role")}>
          <Select
            aria-label="Role"
            value={values.role}
            onChange={(e) => set("role", e.target.value as UserRole)}
          >
            {USER_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="First password"
        hint={PASSWORD_RULES}
        error={errorFor("password")}
      >
        {/* `new-password` stops the browser filling in the Owner's own */}
        <PasswordInput
          aria-label="First password"
          autoComplete="new-password"
          value={values.password}
          onChange={(e) => set("password", e.target.value)}
        />
      </Field>
      {/* outside the field, whose hint gives way to an error */}
      <p
        className="text-[11px] -mt-2 sm:text-xs sm:-mt-3"
        style={{ fontFamily: FONT_BODY, color: C.ink600 }}
      >
        Share this password with the user privately.
      </p>
    </Modal>
  );
}
