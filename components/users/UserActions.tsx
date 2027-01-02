import { useId, useRef } from "react";
import { MoreHorizontal } from "lucide-react";
import { C, FONT_BODY } from "../../lib/theme";

export interface UserAction {
  label: string;
  onClick: () => void;
  /** shown in red: it takes something away from the user */
  danger?: boolean;
  disabled?: boolean;
}

interface UserActionsProps {
  /** whose actions, for screen readers */
  name: string;
  actions: UserAction[];
}

const color = (action: UserAction) => (action.danger ? C.danger : C.ink900);

/** The actions as visible buttons, for a card with room to show them. */
export function UserActionButtons({ name, actions }: UserActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          onClick={action.onClick}
          disabled={action.disabled}
          aria-label={`${action.label}: ${name}`}
          className="rounded-lg px-3 py-1 min-h-8 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-black/5 disabled:opacity-60"
          style={{ color: color(action), border: `1px solid ${C.line}` }}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

const MENU_WIDTH = 176;
const ITEM_HEIGHT = 40;
const MENU_PADDING = 6;
const GAP = 4;

/**
 * The same actions behind a "⋯" button, for a table row.
 *
 * A native popover: the browser draws it above everything, so the table's
 * scroll box cannot cut it off, and closes it on Escape or an outside click.
 */
export function UserActionsMenu({ name, actions }: UserActionsProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = () => menuRef.current?.hidePopover();

  /* under the button, or above it when the screen ends first */
  const place = () => {
    const button = buttonRef.current?.getBoundingClientRect();
    const menu = menuRef.current;
    if (!button || !menu) return;
    const height = actions.length * ITEM_HEIGHT + 2 * MENU_PADDING;
    const below = button.bottom + GAP;
    const fits = below + height <= window.innerHeight;
    menu.style.top = `${fits ? below : button.top - GAP - height}px`;
    menu.style.left = `${button.right - MENU_WIDTH}px`;
    /* it is placed on the screen, not the page, so it would drift off its row */
    window.addEventListener("scroll", close, { capture: true, once: true });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={`Actions for ${name}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
        style={{ border: `1px solid ${C.line}` }}
      >
        <MoreHorizontal size={16} color={C.ink700} aria-hidden />
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        onBeforeToggle={(e) => e.newState === "open" && place()}
        className="fixed inset-auto m-0 rounded-xl shadow-lg"
        style={{
          width: MENU_WIDTH,
          padding: MENU_PADDING,
          background: C.card,
          border: `1px solid ${C.line}`,
          fontFamily: FONT_BODY,
        }}
      >
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => {
              close();
              action.onClick();
            }}
            disabled={action.disabled}
            className="flex w-full items-center rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-black/5 disabled:opacity-60"
            style={{ height: ITEM_HEIGHT, color: color(action) }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
}
