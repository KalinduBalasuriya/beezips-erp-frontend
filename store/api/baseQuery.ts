import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import type {
  BaseQueryApi,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query";
import { FORBIDDEN_MESSAGE } from "../../lib/api/errors";
import type { AuthResponse, ProblemDetails } from "../../lib/api/types";
import { withSessionLock } from "../../lib/auth/sessionLock";
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from "../../lib/auth/tokenStorage";
import { API_BASE_URL } from "../../lib/config";
import { clearSession, selectAccessToken, setSession } from "../slices/authSlice";
import type { AppDispatch, RootState } from "../store";

/** Endpoints that work without an access token, so are never sent one, and
 *  whose 401 is an answer rather than an expired token. */
const TOKENLESS_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout"];

function isTokenless(args: string | FetchArgs): boolean {
  const url = typeof args === "string" ? args : args.url;
  return TOKENLESS_PATHS.includes(url.split("?")[0]);
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  timeout: 15_000,
  prepareHeaders: (headers, { getState, arg }) => {
    headers.set("Accept", "application/json");
    const token = selectAccessToken(getState() as RootState);
    if (token && !isTokenless(arg)) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/** The HTTP status behind an error; a non-JSON body hides it in a parsing error. */
function httpStatus(error: FetchBaseQueryError | undefined) {
  return error?.status === "PARSING_ERROR" ? error.originalStatus : error?.status;
}

/* ---------- token refresh ---------- */

export type RefreshResult =
  | { outcome: "refreshed" }
  /** the session is over and has been cleared; the user must log in again */
  | { outcome: "ended" }
  /** no verdict: the network dropped or the API failed. Anything but a 401
   *  lands here, and the session and its saved token are left alone. */
  | { outcome: "failed" };

interface StoreAccess {
  dispatch: AppDispatch;
  getState: () => unknown;
}

/** Must run inside the session lock, so the token it reads is the latest. */
async function requestRefresh({ dispatch, getState }: StoreAccess): Promise<RefreshResult> {
  const endSession = (): RefreshResult => {
    clearRefreshToken();
    dispatch(clearSession());
    return { outcome: "ended" };
  };

  const refreshToken = getRefreshToken();
  if (!refreshToken) return endSession();

  /* its own signal, never a caller's: this request is shared, and abandoning it
     half way would lose the new token while the old one is already dead */
  const controller = new AbortController();
  const api: BaseQueryApi = {
    signal: controller.signal,
    abort: (reason) => controller.abort(reason),
    dispatch,
    getState,
    extra: undefined,
    endpoint: "refresh",
    type: "mutation",
  };
  const { data, error } = await rawBaseQuery(
    { url: "/auth/refresh", method: "POST", body: { refreshToken } },
    api,
    {},
  );

  if (httpStatus(error) === 401) return endSession();
  const session = data as AuthResponse | null | undefined;
  if (error || !session?.refreshToken) return { outcome: "failed" };

  saveRefreshToken(session.refreshToken, session.refreshTokenExpiresAt);
  dispatch(setSession(session));
  return { outcome: "refreshed" };
}

let refreshInFlight: Promise<RefreshResult> | null = null;

/**
 * Swaps the saved refresh token for a new session. The only code that may call
 * `/auth/refresh`.
 *
 * The token is rotated on every use, and the API treats a second use of the old
 * one as theft and ends all of the user's sessions. So callers in this tab that
 * arrive while one is running share its result, and tabs take turns, each
 * sending the token the one before it saved.
 */
export function refreshSession(store: StoreAccess): Promise<RefreshResult> {
  refreshInFlight ??= withSessionLock(() => requestRefresh(store)).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/* ---------- the base query ---------- */

type ApiBaseQuery = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>;

/** Sends the request; on a 401 gets a new access token and sends it once more. */
const queryWithRefresh: ApiBaseQuery = async (args, api, extraOptions) => {
  const currentToken = () => selectAccessToken(api.getState() as RootState);

  const sentToken = currentToken();
  const result = await rawBaseQuery(args, api, extraOptions);
  if (httpStatus(result.error) !== 401 || isTokenless(args)) return result;

  /* a slow 401 can land after another request already refreshed; the new token
     only needs using then, not replacing */
  const latestToken = currentToken();
  if (!latestToken || latestToken === sentToken) {
    const refresh = await refreshSession(api);
    /* AuthGuard sees the cleared session and goes to the login page */
    if (refresh.outcome === "ended") return result;
    /* reported as a network error whatever the cause, so the page says the
       server could not be reached */
    if (refresh.outcome === "failed") {
      return {
        error: { status: "FETCH_ERROR", error: "The session could not be refreshed" },
        meta: result.meta,
      };
    }
  }
  return rawBaseQuery(args, api, extraOptions);
};

/**
 * Every request to the API goes through here.
 *
 * A 403 means the user is signed in but lacks the role, so the session is left
 * alone. Its body, often empty, is replaced with problem details the helpers in
 * lib/api/errors.ts already turn into the message a page shows.
 */
export const baseQuery: ApiBaseQuery = async (args, api, extraOptions) => {
  const result = await queryWithRefresh(args, api, extraOptions);
  if (httpStatus(result.error) === 403 && !isTokenless(args)) {
    const data: ProblemDetails = {
      status: 403,
      title: FORBIDDEN_MESSAGE,
      detail: FORBIDDEN_MESSAGE,
    };
    return { error: { status: 403, data }, meta: result.meta };
  }
  return result;
};
