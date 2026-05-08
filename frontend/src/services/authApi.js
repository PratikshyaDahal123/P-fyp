import { baseApi } from './baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // POST /api/auth/register
    register: builder.mutation({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),

    // POST /api/auth/login
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),

    // GET /api/auth/me
    getMe: builder.query({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),

    // PUT /api/auth/me
    updateMe: builder.mutation({
      query: (body) => ({ url: '/auth/me', method: 'PUT', body }),
      invalidatesTags: ['Auth'],
    }),

    // PUT /api/auth/password
    changePassword: builder.mutation({
      query: (body) => ({ url: '/auth/password', method: 'PUT', body }),
    }),

    // PUT /api/auth/settings
    updateSettings: builder.mutation({
      query: (body) => ({ url: '/auth/settings', method: 'PUT', body }),
      invalidatesTags: ['Auth'],
    }),

    // DELETE /api/auth/me
    deleteMe: builder.mutation({
      query: () => ({ url: '/auth/me', method: 'DELETE' }),
      invalidatesTags: ['Auth'],
    }),

    // PUT /api/auth/profile-picture (upload)
    uploadProfilePicture: builder.mutation({
      query: (formData) => ({
        url: '/auth/profile-picture',
        method: 'PUT',
        body: formData,
      }),
      invalidatesTags: ['Auth'],
    }),

    // DELETE /api/auth/profile-picture
    deleteProfilePicture: builder.mutation({
      query: () => ({ url: '/auth/profile-picture', method: 'DELETE' }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useUpdateSettingsMutation,
  useDeleteMeMutation,
  useUploadProfilePictureMutation,
  useDeleteProfilePictureMutation,
} = authApi;
