import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthResponse, AuthUserDto } from "../../lib/api/types";
import type { RootState } from "../store";

/** `initializing` until the app knows whether a saved session can be resumed;
 *  `unreachable` when the API could not say, so the session is kept for a retry. */
export type AuthStatus = "initializing" | "authenticated" | "unauthenticated" | "unreachable";

interface AuthState {
  user: AuthUserDto | null;
  /** memory only: never write this to storage */
  accessToken: string | null;
  /** ISO date-time */
  accessTokenExpiresAt: string | null;
  status: AuthStatus;
  /** the user chose to log out, rather than the session ending by itself */
  loggedOut: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  accessTokenExpiresAt: null,
  status: "initializing",
  loggedOut: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    /** Signs the user in. The caller saves the refresh token through
     *  lib/auth/tokenStorage; it is not kept in Redux. */
    setSession: (state, { payload }: PayloadAction<AuthResponse>) => {
      state.user = payload.user;
      state.accessToken = payload.accessToken;
      state.accessTokenExpiresAt = payload.accessTokenExpiresAt;
      state.status = "authenticated";
      state.loggedOut = false;
    },
    /** New details for the signed-in user; ignored if they are no longer the one. */
    updateUser: (state, { payload }: PayloadAction<AuthUserDto>) => {
      if (state.user?.id === payload.id) state.user = { ...state.user, ...payload };
    },
    /** Signs the user out. The caller clears the saved refresh token. */
    clearSession: (state, { payload }: PayloadAction<{ byUser: boolean } | undefined>) => {
      state.user = null;
      state.accessToken = null;
      state.accessTokenExpiresAt = null;
      state.status = "unauthenticated";
      /* stays set if a late 401 clears the session again */
      if (payload?.byUser) state.loggedOut = true;
    },
    setStatus: (state, { payload }: PayloadAction<AuthStatus>) => {
      state.status = payload;
    },
  },
});

export const { setSession, updateUser, clearSession, setStatus } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectCurrentUser = (state: RootState): AuthUserDto | null => state.auth.user;
export const selectAccessToken = (state: RootState): string | null => state.auth.accessToken;
export const selectAccessTokenExpiresAt = (state: RootState): string | null =>
  state.auth.accessTokenExpiresAt;
export const selectAuthStatus = (state: RootState): AuthStatus => state.auth.status;
export const selectLoggedOut = (state: RootState): boolean => state.auth.loggedOut;
export const selectIsAuthenticated = (state: RootState): boolean =>
  state.auth.status === "authenticated";
/** The user's first role, or null when signed out or without one. */
export const selectUserRole = (state: RootState): string | null =>
  state.auth.user?.roles[0] ?? null;
