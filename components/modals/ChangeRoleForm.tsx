import { useState } from "react";
import { UserCog } from "lucide-react";
import { getApiErrorMessages } from "../../lib/api/errors";
import type { UserDto } from "../../lib/api/types";
import { USER_ROLES, type UserRole } from "../../lib/auth/roles";
import { C, FONT_BODY } from "../../lib/theme";
import { useChangeUserRoleMutation } from "../../store/api/usersApi";
import Modal from "./Modal";
import Field from "../ui/Field";
import Select from "../ui/Select";
import FormErrors from "./FormErrors";

interface ChangeRoleFormProps {
  user: UserDto;
  onClose: () => void;
  /** receives the new role, for the confirmation message */
  onSaved: (role: UserRole) => void;
}

/** Gives a user another role, which also ends their sessions. */
export default function ChangeRoleForm({ user, onClose, onSaved }: ChangeRoleFormProps) {
  const [changeRole, { isLoading: saving }] = useChangeUserRoleMutation();

  /* undefined for a user without a role, so that one has to be chosen */
  const current = USER_ROLES.find((r) => r === user.role);
  const [role, setRole] = useState(current);
  /* what the API rejected the last save with; cleared on the next attempt */
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const submit = async () => {
    if (saving || !role) return;
    setServerErrors([]);
    try {
      await changeRole({ id: user.id, role }).unwrap();
      onSaved(role);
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
      title="Change role"
      subtitle={user.fullName}
      icon={UserCog}
      onClose={onClose}
      submitLabel="Change role"
      onSubmit={submit}
      submitting={saving}
      submitDisabled={role === current}
    >
      <FormErrors messages={serverErrors} title="The role cannot be changed" />

      <Field label="Role">
        <Select
          aria-label="Role"
          value={role ?? ""}
          onChange={(e) => setRole(e.target.value as UserRole)}
        >
          {!current && (
            <option value="" disabled>
              Choose a role
            </option>
          )}
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </Field>
      <p className="text-[11px] sm:text-xs" style={{ fontFamily: FONT_BODY, color: C.ink600 }}>
        They will need to log in again.
      </p>
    </Modal>
  );
}
