import { useState } from "react";
import { KeyRound } from "lucide-react";
import {
  PASSWORD_RULES,
  resetPasswordSchema,
  validate,
  type FormIssues,
} from "../../lib/schemas";
import { getApiErrorMessages, isNotFound } from "../../lib/api/errors";
import type { UserDto } from "../../lib/api/types";
import { C, FONT_BODY } from "../../lib/theme";
import { useResetUserPasswordMutation } from "../../store/api/usersApi";
import Modal from "./Modal";
import Field from "../ui/Field";
import PasswordInput from "../ui/PasswordInput";
import FormErrors from "./FormErrors";

interface ResetPasswordFormProps {
  user: UserDto;
  onClose: () => void;
  onSaved: () => void;
}

/** Gives a user a new password, which also unlocks them and ends their sessions. */
export default function ResetPasswordForm({ user, onClose, onSaved }: ResetPasswordFormProps) {
  const [resetPassword, { isLoading: saving }] = useResetUserPasswordMutation();

  const [newPassword, setNewPassword] = useState("");
  /* hidden until the first save attempt, so a half-typed form isn't scolded */
  const [issues, setIssues] = useState<FormIssues | null>(null);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const submit = async () => {
    if (saving) return;
    const result = validate(resetPasswordSchema, { newPassword });
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues(null);
    setServerErrors([]);

    try {
      await resetPassword({ id: user.id, ...result.data }).unwrap();
      onSaved();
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
      title="Reset password"
      subtitle={user.fullName}
      icon={KeyRound}
      onClose={onClose}
      submitLabel="Reset password"
      onSubmit={submit}
      submitting={saving}
    >
      <FormErrors
        messages={[...(issues?.form ?? []), ...serverErrors]}
        title="The password cannot be reset"
      />

      <Field
        label="New password"
        hint={PASSWORD_RULES}
        error={issues?.fields.newPassword || undefined}
      >
        {/* `new-password` stops the browser filling in the Owner's own */}
        <PasswordInput
          aria-label="New password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            setIssues(null);
          }}
        />
      </Field>
      <p className="text-[11px] sm:text-xs" style={{ fontFamily: FONT_BODY, color: C.ink600 }}>
        This also unlocks the account. Share the new password with them privately; they will need to
        log in again.
      </p>
    </Modal>
  );
}
