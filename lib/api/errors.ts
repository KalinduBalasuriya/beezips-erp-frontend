import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";
import type { ProblemDetails } from "./types";

/**
 * Turns whatever an API call failed with into messages fit to show an operator.
 *
 * Validation failures carry the API's own wording, which is written for staff
 * and is shown as-is. Everything else — a network drop, a 500, a stack trace —
 * is replaced by a plain sentence, so a raw error never reaches the floor
 * (spec §35).
 */

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const UNEXPECTED = "Something went wrong while saving. Please try again.";

/** Shown when the user is logged in but their role may not do this. */
export const FORBIDDEN_MESSAGE = "You don't have access to this.";

function isProblemDetails(data: unknown): data is ProblemDetails {
  return typeof data === "object" && data !== null;
}

/** Validation errors arrive either as a flat list (the API's handler) or as
 *  ASP.NET's per-field dictionary (model binding failures). */
function flattenErrors(errors: ProblemDetails["errors"]): string[] {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors;
  return Object.values(errors).flat();
}

export function getApiErrorMessages(
  error: FetchBaseQueryError | SerializedError | undefined,
  /** for endpoints that put their reason in `title` when they send nothing else */
  { useTitle = false }: { useTitle?: boolean } = {},
): string[] {
  if (!error) return [];

  /* SerializedError: thrown inside the client rather than returned by the API */
  if (!("status" in error)) return [UNEXPECTED];

  if (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR") {
    return [UNREACHABLE];
  }

  if (typeof error.status === "number" && error.status < 500 && isProblemDetails(error.data)) {
    const messages = flattenErrors(error.data.errors);
    if (messages.length > 0) return messages;
    if (error.data.detail) return [error.data.detail];
    if (useTitle && error.data.title) return [error.data.title];
  }

  return [UNEXPECTED];
}

/** True when the API answered that the record does not exist. */
export function isNotFound(error: FetchBaseQueryError | SerializedError | undefined): boolean {
  return !!error && "status" in error && error.status === 404;
}

/** One sentence for a page that could not load: the API's own validation
 *  message, `detail` or `title` when it sent one, else `fallback`. */
export function getApiLoadErrorMessage(
  error: FetchBaseQueryError | SerializedError | undefined,
  fallback: string,
): string {
  if (!error || !("status" in error)) return fallback;
  if (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR") return UNREACHABLE;
  if (!isProblemDetails(error.data)) return fallback;
  const { errors, detail, title } = error.data;
  return flattenErrors(errors).join(" ") || detail || title || fallback;
}

/** The `title` the API gave for a rejected request, exactly as sent, e.g. why a
 *  login was refused. Server faults (5xx) and replies without one get
 *  `fallback`. */
export function getApiErrorTitle(
  error: FetchBaseQueryError | SerializedError | undefined,
  fallback: string,
): string {
  if (!error || !("status" in error)) return fallback;
  if (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR") return UNREACHABLE;
  if (typeof error.status !== "number" || error.status >= 500) return fallback;
  return (isProblemDetails(error.data) && error.data.title) || fallback;
}
