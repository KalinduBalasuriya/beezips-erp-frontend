import type { UserDto } from "../../lib/api/types";
import { EMPTY_VALUE, localDate } from "../../lib/format";
import { C, FONT_BODY } from "../../lib/theme";
import { UserActionButtons, UserActionsMenu, type UserAction } from "./UserActions";

type UserStatus = "Active" | "Deactivated" | "Locked";

/** A deactivated user cannot log in whether locked or not, so that comes first. */
function userStatus(user: UserDto): UserStatus {
  if (!user.isActive) return "Deactivated";
  return user.isLockedOut ? "Locked" : "Active";
}

const STATUS_TONE: Record<UserStatus, { background: string; color: string }> = {
  Active: { background: C.successBg, color: C.success },
  Deactivated: { background: C.line, color: C.ink600 },
  Locked: { background: C.dangerBg, color: C.danger },
};

function StatusBadge({ status, dense = false }: { status: UserStatus; dense?: boolean }) {
  return (
    <span
      title={status === "Locked" ? "Too many wrong passwords in the last 15 minutes" : undefined}
      className={`inline-block rounded-full font-semibold shrink-0 whitespace-nowrap ${
        dense ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      style={STATUS_TONE[status]}
    >
      {status}
    </span>
  );
}

function You() {
  return (
    <span className="font-normal" style={{ color: C.ink600 }}>
      {" "}
      (you)
    </span>
  );
}

interface UsersTableProps {
  users: UserDto[];
  /** marks that user's own row */
  currentUserId: string | undefined;
  actionsFor: (user: UserDto) => UserAction[];
}

/* on the details only: a dimmed button would look disabled */
const dimmed = (user: UserDto) => (user.isActive ? "" : "opacity-60");
const cellClass = "px-3 first:pl-5 last:pr-5 py-3";

/** Every user: a card each on a phone, a table from `md` up. */
export default function UsersTable({ users, currentUserId, actionsFor }: UsersTableProps) {
  return (
    <>
      <div className="md:hidden space-y-2.5">
        {users.map((user) => (
          <div
            key={user.id}
            className="rounded-xl p-3"
            style={{ background: C.card, border: `1px solid ${C.line}`, fontFamily: FONT_BODY }}
          >
            <div className={`flex items-start justify-between gap-3 ${dimmed(user)}`}>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold wrap-break-word" style={{ color: C.ink900 }}>
                  {user.fullName}
                  {user.id === currentUserId && <You />}
                </p>
                <p className="text-xs mt-0.5 break-all" style={{ color: C.ink600 }}>
                  {user.email}
                </p>
              </div>
              <StatusBadge status={userStatus(user)} dense />
            </div>
            <div
              className={`mt-2 pt-2 grid grid-cols-2 gap-x-3 text-[13px] ${dimmed(user)}`}
              style={{ borderTop: `1px solid ${C.line}`, color: C.ink700 }}
            >
              {[
                ["Role", user.role ?? EMPTY_VALUE],
                ["Created", localDate(user.createdAt)],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[10px] uppercase tracking-wide" style={{ color: C.ink400 }}>
                    {label}
                  </p>
                  <p>{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <UserActionButtons name={user.fullName} actions={actionsFor(user)} />
            </div>
          </div>
        ))}
      </div>

      <div
        className="hidden md:block rounded-2xl"
        style={{ background: C.card, border: `1px solid ${C.line}` }}
      >
        <div className="overflow-x-auto scroll-touch">
          <table className="w-full text-sm" style={{ fontFamily: FONT_BODY }}>
            <thead>
              <tr style={{ color: C.ink400 }}>
                {["Full name", "Email", "Role", "Status", "Created"].map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="text-left font-medium px-3 first:pl-5 last:pr-5 py-2.5 text-xs uppercase tracking-wide whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
                <th scope="col" className="px-3 last:pr-5 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} style={{ borderTop: `1px solid ${C.line}`, color: C.ink600 }}>
                  <td className={`${cellClass} font-medium ${dimmed(user)}`} style={{ color: C.ink900 }}>
                    {user.fullName}
                    {user.id === currentUserId && <You />}
                  </td>
                  <td className={`${cellClass} min-w-44 wrap-anywhere ${dimmed(user)}`}>{user.email}</td>
                  <td className={`${cellClass} ${dimmed(user)}`}>{user.role ?? EMPTY_VALUE}</td>
                  <td className={`${cellClass} ${dimmed(user)}`}>
                    <StatusBadge status={userStatus(user)} />
                  </td>
                  <td className={`${cellClass} whitespace-nowrap ${dimmed(user)}`}>
                    {localDate(user.createdAt)}
                  </td>
                  <td className="px-3 last:pr-5 py-2 text-right">
                    <UserActionsMenu name={user.fullName} actions={actionsFor(user)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
