import { useState } from "react";
import { UserPen } from "lucide-react";
import {
  userDetailsSchema,
  validate,
  type FormIssues,
  type UserDetailsInput,
} from "../../lib/schemas";
import { getApiErrorMessages, isNotFound } from "../../lib/api/errors";
import type { UserDto } from "../../lib/api/types";
import { useUpdateUserMutation } from "../../store/api/usersApi";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { selectCurrentUser } from "../../store/slices/authSlice";
import { refreshCurrentUser } from "../../store/thunks/authThunks";
import Modal from "./Modal";
import Field from "../ui/Field";
import TextInput from "../ui/TextInput";
import FormErrors from "./FormErrors";

interface EditUserFormProps {
  user: UserDto;
  onClose: () => void;
  /** receives the name that was saved, for the confirmation message */
  onSaved: (name: string) => void;
}

/** Corrects a user's name or email. */
export default function EditUserForm({ user, onClose, onSaved }: EditUserFormProps) {
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation();
  const currentUserId = useAppSelector(selectCurrentUser)?.id;
  const dispatch = useAppDispatch();

  const [values, setValues] = useState<UserDetailsInput>({
    fullName: user.fullName,
    email: user.email,
  });
  /* hidden until the first save attempt, so a half-typed form isn't scolded */
  const [issues, setIssues] = useState<FormIssues | null>(null);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const set = (key: keyof UserDetailsInput, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setIssues((i) => (i ? { ...i, fields: { ...i.fields, [key]: "" } } : i));
  };
  const errorFor = (key: keyof UserDetailsInput) => issues?.fields[key] || undefined;
  const unchanged =
    values.fullName.trim() === user.fullName && values.email.trim() === user.email;

  const submit = async () => {
    if (saving) return;
    const result = validate(userDetailsSchema, values);
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      await updateUser({ id: user.id, ...result.data }).unwrap();
      /* the top bar shows the session's copy of the name, not the list's */
      if (user.id === currentUserId) dispatch(refreshCurrentUser());
      onSaved(result.data.fullName);
    } catch (e) {
      const error = e as Parameters<typeof getApiErrorMessages>[0];
      setServerErrors(
        isNotFound(error)
          ? ["This user no longer exists."]
          : getApiErrorMessages(error, { useTitle: true }),
      );
    }
  };

  return (
    <Modal
      title="Edit user"
      subtitle={user.fullName}
      icon={UserPen}
      onClose={onClose}
      submitLabel="Save changes"
      onSubmit={submit}
      submitting={saving}
      submitDisabled={unchanged}
    >
      <FormErrors
        messages={[...(issues?.form ?? []), ...serverErrors]}
        title="These changes cannot be saved"
      />

      <Field label="Full name" error={errorFor("fullName")}>
        <TextInput
          aria-label="Full name"
          autoComplete="off"
          value={values.fullName}
          onChange={(e) => set("fullName", e.target.value)}
        />
      </Field>
      <Field label="Email" hint="The email is also the login name." error={errorFor("email")}>
        <TextInput
          type="email"
          aria-label="Email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
        />
      </Field>
    </Modal>
  );
}
