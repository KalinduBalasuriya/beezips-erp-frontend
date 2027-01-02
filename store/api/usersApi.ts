import { baseApi } from "./baseApi";
import type {
  ChangeUserRoleRequest,
  CreateUserRequest,
  ResetUserPasswordRequest,
  SetUserActiveRequest,
  UpdateUserRequest,
  UserDto,
} from "../../lib/api/types";

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /* the API answers 403 to anyone but the Owner */
    getUsers: build.query<UserDto[], void>({
      query: () => "/users",
      providesTags: ["User"],
    }),

    createUser: build.mutation<UserDto, CreateUserRequest>({
      query: (body) => ({ url: "/users", method: "POST", body }),
      invalidatesTags: (_result, error) => (error ? [] : ["User"]),
    }),

    updateUser: build.mutation<void, UpdateUserRequest>({
      query: ({ id, ...body }) => ({
        url: `/users/${encodeURIComponent(id)}`,
        method: "PUT",
        body,
      }),
      /* a 404 means the list is out of date, so that refreshes it too */
      invalidatesTags: (_result, error) => (!error || error.status === 404 ? ["User"] : []),
    }),

    changeUserRole: build.mutation<void, ChangeUserRoleRequest>({
      query: ({ id, ...body }) => ({
        url: `/users/${encodeURIComponent(id)}/role`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, error) => (error ? [] : ["User"]),
    }),

    resetUserPassword: build.mutation<void, ResetUserPasswordRequest>({
      query: ({ id, ...body }) => ({
        url: `/users/${encodeURIComponent(id)}/reset-password`,
        method: "POST",
        body,
      }),
      /* it unlocks the account, so the status changes; a 404 as above */
      invalidatesTags: (_result, error) => (!error || error.status === 404 ? ["User"] : []),
    }),

    setUserActive: build.mutation<void, SetUserActiveRequest>({
      query: ({ id, ...body }) => ({
        url: `/users/${encodeURIComponent(id)}/active`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, error) => (!error || error.status === 404 ? ["User"] : []),
    }),
  }),
});

export const {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useChangeUserRoleMutation,
  useResetUserPasswordMutation,
  useSetUserActiveMutation,
} = usersApi;
