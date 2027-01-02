"use client";

import type { InputHTMLAttributes } from "react";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { C } from "../../lib/theme";
import TextInput from "./TextInput";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/**
 * Password field with a show/hide button. Inside a `Field`, pass `aria-label`
 * too: otherwise the button's label becomes part of the input's name.
 */
export default function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <span className="relative block">
      <TextInput
        {...props}
        type={visible ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        style={{ ...props.style, paddingRight: 44 }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        <Icon size={17} color={C.ink600} />
      </button>
    </span>
  );
}
