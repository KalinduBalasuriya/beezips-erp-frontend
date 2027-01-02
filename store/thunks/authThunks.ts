import { createAsyncThunk } from "@reduxjs/toolkit";
import { getApiErrorTitle } from "../../lib/api/errors";
import type { LoginRequest } from "../../lib/api/types";
import { withSessionLock } from "../../lib/auth/sessionLock";
import {
  clearRefreshToken,
  getRefreshToken,
  getRefreshTokenExpiresAt,
  saveRefreshToken,
} from "../../lib/auth/tokenStorage";
import { authApi } from "../api/authApi";
import { refreshSession } from "../api/baseQuery";
import { clearSession, setSession, setStatus, updateUser } from "../slices/authSlice";
import type { AppDispatch, RootState } from "../store";

/** Logs in and starts the session. Rejects with the message to show. */
export const login = createAsyncThunk<
  void,
  LoginRequest,
  { state: RootState; dispatch: AppDispatch; rejectValue: string }
>("auth/login", async (credentials, { dispatch, rejectWithValue }) => {
  /* untracked: RTK Query would otherwise keep the response, refresh token
     included, in its mutation cache */
  const { data, error } = await dispatch(
    authApi.endpoints.login.initiate(credentials, { track: false }),
  );
  if (!data) {
    return rejectWithValue(getApiErrorTitle(error, "Could not log in. Please try again."));
  }

  saveRefreshToken(data.refreshToken, data.refreshTokenExpiresAt);
  dispatch(setSession(data));
});

function hasUsableRefreshToken(): boolean {
  const expiresAt = getRefreshTokenExpiresAt();
  /* an unreadable date parses to NaN, which is never in the future */
  return !!getRefreshToken() && !!expiresAt && Date.parse(expiresAt) > Date.now();
}

/** Resumes the saved session when the app loads, or on a retry. Only a 401 ends
 *  it: when the API cannot be reached or fails, the token is kept and the
 *  status becomes `unreachable`. */
export const restoreSession = createAsyncThunk<
  void,
  void,
  { state: RootState; dispatch: AppDispatch }
>("auth/restoreSession", async (_, { dispatch, getState }) => {
  dispatch(setStatus("initializing"));
  if (hasUsableRefreshToken()) {
    const { outcome } = await refreshSession({ dispatch, getState });
    if (outcome !== "failed") return;
    /* without a token, another tab logged out meanwhile */
    if (getRefreshToken()) {
      dispatch(setStatus("unreachable"));
      return;
    }
  }
  clearRefreshToken();
  dispatch(clearSession());
});

/** Re-reads the signed-in user after their details changed. If it fails the old
 *  ones stay until the next token refresh, which brings them as well. */
export const refreshCurrentUser = createAsyncThunk<
  void,
  void,
  { state: RootState; dispatch: AppDispatch }
>("auth/refreshCurrentUser", async (_, { dispatch }) => {
  const { data } = await dispatch(
    authApi.endpoints.getCurrentUser.initiate(undefined, { subscribe: false, forceRefetch: true }),
  );
  if (data) dispatch(updateUser(data));
});

/** Logs out. Ends the session here whatever the API answers. It takes the
 *  session lock so that no tab swaps the token, or saves a new one, meanwhile. */
export const logout = createAsyncThunk<
  void,
  void,
  { state: RootState; dispatch: AppDispatch }
>("auth/logout", (_, { dispatch }) =>
  withSessionLock(async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      await dispatch(authApi.endpoints.logout.initiate({ refreshToken }, { track: false }));
    }
    clearRefreshToken();
    dispatch(clearSession({ byUser: true }));
  }),
);
