import { baseApi } from "./baseApi";
import type { AuthResponse, AuthUserDto, LoginRequest, LogoutRequest } from "../../lib/api/types";

/* Called through the thunks in store/thunks/authThunks.ts, which also keep
   the session in step; no hooks are exported so a component cannot skip that. */
export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),

    getCurrentUser: build.query<AuthUserDto, void>({
      query: () => "/auth/me",
    }),

    /* a short timeout, as the user is waiting and the answer changes nothing;
       `keepalive` lets it finish if they close the tab meanwhile */
    logout: build.mutation<void, LogoutRequest>({
      query: (body) => ({
        url: "/auth/logout",
        method: "POST",
        body,
        timeout: 5_000,
        keepalive: true,
      }),
    }),
  }),
});
