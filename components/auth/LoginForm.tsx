"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { C, FONT_BODY, FONT_HEAD } from "../../lib/theme";
import { useAppDispatch } from "../../store/hooks";
import { login } from "../../store/thunks/authThunks";
import Field from "../ui/Field";
import PasswordInput from "../ui/PasswordInput";
import TextInput from "../ui/TextInput";

/** Logs the user in. GuestGuard, around it, then moves them on. */
export default function LoginForm() {
  const dispatch = useAppDispatch();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  /* a second Enter can arrive before the disabled button has rendered */
  const inFlight = useRef(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;

    /* the inputs are uncontrolled, so the password is never in React state */
    const form = e.currentTarget;
    const values = new FormData(form);
    setSubmitting(true);
    setError("");

    const result = await dispatch(
      login({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
      }),
    );

    const passwordInput = form.elements.namedItem("password") as HTMLInputElement | null;
    if (passwordInput) passwordInput.value = "";

    if (login.fulfilled.match(result)) return;
    setError(result.payload ?? "Could not log in. Please try again.");
    setSubmitting(false);
    inFlight.current = false;
    passwordInput?.focus();
  };

  return (
    /* `post` keeps the password out of the URL if the form is submitted before
       the page has hydrated */
    <form method="post" onSubmit={handleSubmit}>
      <h1
        className="text-xl font-semibold leading-tight sm:text-2xl"
        style={{ fontFamily: FONT_HEAD, color: C.ink900 }}
      >
        Log in
      </h1>
      <p className="mt-1.5 mb-6 text-[13px] sm:mb-7 sm:text-sm" style={{ color: C.ink600 }}>
        Enter your email and password to continue.
      </p>

      <Field label="Email">
        <TextInput
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" aria-label="Password" autoComplete="current-password" required />
      </Field>

      <button
        type="submit"
        disabled={submitting}
        aria-busy={submitting}
        className="mt-2 flex w-full items-center justify-center gap-2 px-4 py-1 min-h-8 sm:py-2 sm:min-h-11 rounded-lg text-[13px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100 sm:text-sm"
        style={{ fontFamily: FONT_BODY, color: C.ink900, background: C.brand }}
      >
        {submitting && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
        {submitting ? "Logging in…" : "Log in"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg px-3 py-2.5 text-[13px] sm:text-sm"
          style={{ background: C.dangerBg, border: `1px solid ${C.line}`, color: C.danger }}
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </form>
  );
}
