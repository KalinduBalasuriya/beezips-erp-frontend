import { useEffect, useRef, useState } from "react";
import { ChevronDown, LoaderCircle, LogOut } from "lucide-react";
import { C, FONT_BODY, FONT_HEAD } from "../../lib/theme";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { selectCurrentUser, selectUserRole } from "../../store/slices/authSlice";
import { logout } from "../../store/thunks/authThunks";

/** "Nimal Perera" → "NP"; a single name gives one letter. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => w.charAt(0).toUpperCase()).join("");
}

/** Who is signed in, and the way out. The name and role sit beside the avatar
 *  from `lg` up; on smaller screens they are inside the menu. */
export default function UserMenu() {
  const user = useAppSelector(selectCurrentUser);
  const role = useAppSelector(selectUserRole);
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const name = user.fullName || user.email;

  /* AuthGuard goes to the login page once the session is cleared */
  const handleLogout = () => {
    setLoggingOut(true);
    dispatch(logout());
  };

  return (
    <div ref={rootRef} className="relative shrink-0" style={{ fontFamily: FONT_BODY }}>
      <button
        ref={buttonRef}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Account: ${name}`}
        className="flex h-11 min-w-11 items-center justify-center gap-2.5 rounded-full lg:pl-1 lg:pr-2"
      >
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold sm:h-[38px] sm:w-[38px] sm:text-sm"
          style={{ background: C.brand, color: C.ink900, fontFamily: FONT_HEAD }}
        >
          {initials(name)}
        </span>
        <span className="hidden min-w-0 max-w-40 text-left lg:block">
          <span className="block truncate text-sm font-semibold leading-tight" style={{ color: C.ink900 }}>
            {name}
          </span>
          {role && (
            <span className="mt-0.5 block truncate text-xs leading-tight" style={{ color: C.ink600 }}>
              {role}
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          color={C.ink600}
          className={`hidden shrink-0 transition-transform lg:block ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 w-60 rounded-xl p-1.5 shadow-lg"
          style={{ background: C.card, border: `1px solid ${C.line}` }}
        >
          <div className="px-3 py-2">
            <p className="text-sm font-semibold wrap-break-word" style={{ color: C.ink900 }}>
              {name}
            </p>
            {role && (
              <p className="mt-0.5 text-xs" style={{ color: C.ink600 }}>
                {role}
              </p>
            )}
          </div>
          <div className="my-1 h-px" style={{ background: C.line }} />
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            aria-busy={loggingOut}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-black/5 disabled:opacity-60"
            style={{ color: C.danger }}
          >
            {loggingOut ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden />
            ) : (
              <LogOut size={16} aria-hidden />
            )}
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
