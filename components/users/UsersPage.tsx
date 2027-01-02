"use client";

import { useState } from "react";
import { Plus, UserCog } from "lucide-react";
import {
  getApiErrorMessages,
  getApiLoadErrorMessage,
} from "../../lib/api/errors";
import type { UserDto } from "../../lib/api/types";
import { C, FONT_BODY } from "../../lib/theme";
import { useGetUsersQuery, useSetUserActiveMutation } from "../../store/api/usersApi";
import { useAppSelector } from "../../store/hooks";
import { selectCurrentUser } from "../../store/slices/authSlice";
import { useModals } from "../layout/AppShell";
import FormErrors from "../modals/FormErrors";
import PageHeader from "../ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import type { UserAction } from "./UserActions";
import UsersTable from "./UsersTable";

/** Everyone who can log in. Its route admits only those who manage users. */
export default function UsersPage() {
  const { open, notify } = useModals();
  const currentUserId = useAppSelector(selectCurrentUser)?.id;
  const { data, isError, error, isFetching, refetch } = useGetUsersQuery();
  const users = isError ? undefined : data;

  const [setActive, { isLoading: reactivating }] = useSetUserActiveMutation();
  /* there is no dialog to show a failed reactivation in */
  const [reactivateErrors, setReactivateErrors] = useState<string[]>([]);

  const reactivate = async (user: UserDto) => {
    setReactivateErrors([]);
    try {
      await setActive({ id: user.id, isActive: true }).unwrap();
      notify(`${user.fullName} reactivated`);
    } catch (e) {
      const messages = getApiErrorMessages(e as Parameters<typeof getApiErrorMessages>[0], {
        useTitle: true,
      });
      setReactivateErrors(messages.map((m) => `${user.fullName}: ${m}`));
    }
  };

  const actionsFor = (user: UserDto): UserAction[] => {
    const edit = { label: "Edit", onClick: () => open("editUser", { user }) };
    /* the Owner cannot shut themselves out from here */
    if (user.id === currentUserId) return [edit];
    return [
      edit,
      { label: "Change role", onClick: () => open("changeRole", { user }) },
      { label: "Reset password", onClick: () => open("resetPassword", { user }) },
      user.isActive
        ? { label: "Deactivate", onClick: () => open("deactivateUser", { user }), danger: true }
        : { label: "Reactivate", onClick: () => reactivate(user), disabled: reactivating },
    ];
  };

  const list = () => {
    if (!users) {
      return isError && !isFetching ? (
        <ErrorState
          message={getApiLoadErrorMessage(error, "Users could not be loaded.")}
          onRetry={() => refetch()}
        />
      ) : (
        <div className="space-y-2.5" aria-busy="true" aria-label="Loading users">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      );
    }
    return users.length === 0 ? (
      <EmptyState message="No users yet." />
    ) : (
      <UsersTable
        users={users}
        currentUserId={currentUserId}
        actionsFor={actionsFor}
      />
    );
  };

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-7">
      <PageHeader
        icon={UserCog}
        title="Users"
        subtitle={
          users &&
          `${users.length} ${users.length === 1 ? "user" : "users"} · ${users.filter((u) => u.isActive).length} active`
        }
        action={
          <button
            type="button"
            onClick={() => open("user")}
            className="flex items-center justify-center gap-2 rounded-lg px-4 py-1 min-h-8 sm:py-2 sm:min-h-11 text-[13px] sm:text-sm font-semibold self-start sm:self-auto shrink-0 transition-transform active:scale-[0.98]"
            style={{ fontFamily: FONT_BODY, color: C.ink900, background: C.brand }}
          >
            <Plus size={15} aria-hidden /> New user
          </button>
        }
      />
      <FormErrors messages={reactivateErrors} title="The user could not be reactivated" />
      {list()}
    </div>
  );
}
