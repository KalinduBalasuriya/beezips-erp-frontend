import { useState } from "react";
import { UserX } from "lucide-react";
import { getApiErrorMessages } from "../../lib/api/errors";
import type { UserDto } from "../../lib/api/types";
import { C, FONT_BODY } from "../../lib/theme";
import { useSetUserActiveMutation } from "../../store/api/usersApi";
import Modal from "./Modal";
import FormErrors from "./FormErrors";

interface DeactivateUserDialogProps {
  user: UserDto;
  onClose: () => void;
  onSaved: () => void;
}

/** Confirms shutting a user out. This is how one is removed: there is no delete. */
export default function DeactivateUserDialog({ user, onClose, onSaved }: DeactivateUserDialogProps) {
  const [setActive, { isLoading: saving }] = useSetUserActiveMutation();
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const submit = async () => {
    if (saving) return;
    setServerErrors([]);
    try {
      await setActive({ id: user.id, isActive: false }).unwrap();
      onSaved();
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
      title="Deactivate user"
      subtitle={user.email}
      icon={UserX}
      onClose={onClose}
      submitLabel="Deactivate"
      onSubmit={submit}
      submitting={saving}
    >
      <FormErrors messages={serverErrors} title="This user cannot be deactivated" />
      <p
        className="text-[13px] leading-relaxed wrap-break-word sm:text-sm"
        style={{ fontFamily: FONT_BODY, color: C.ink700 }}
      >
        {user.fullName} won&apos;t be able to log in. Their past records stay. Continue?
      </p>
    </Modal>
  );
}
