import { baseApi } from './baseApi';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/admin/stats
    getStats: builder.query({
      query: () => '/admin/stats',
      transformResponse: (response) => response.data || response,
      providesTags: ['Admin'],
    }),

    // GET /api/admin/users?role=&isActive=&search=
    getUsers: builder.query({
      query: (params = {}) => ({ url: '/admin/users', params }),
      transformResponse: (response) => response.data || [],
      providesTags: ['Admin'],
    }),

    // GET /api/admin/users/:id
    getUser: builder.query({
      query: (id) => `/admin/users/${id}`,
      transformResponse: (response) => response.data || response,
      providesTags: (_, __, id) => [{ type: 'Admin', id }],
    }),

    // PUT /api/admin/users/:id
    updateUser: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/users/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Admin'],
    }),

    // DELETE /api/admin/users/:id
    deleteUser: builder.mutation({
      query: (id) => ({ url: `/admin/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Admin'],
    }),

    // PUT /api/admin/users/:id/status
    setUserStatus: builder.mutation({
      query: ({ id, isActive }) => ({ url: `/admin/users/${id}/status`, method: 'PUT', body: { isActive } }),
      invalidatesTags: ['Admin'],
    }),

    // PUT /api/admin/users/:id/role
    setUserRole: builder.mutation({
      query: ({ id, role }) => ({ url: `/admin/users/${id}/role`, method: 'PUT', body: { role } }),
      invalidatesTags: ['Admin'],
    }),

    // GET /api/admin/dietitians/pending
    getPendingDietitians: builder.query({
      query: () => '/admin/dietitians/pending',
      transformResponse: (response) => response.data || [],
      providesTags: ['Admin'],
    }),

    // GET /api/admin/dietitians?isApproved=true|false
    getAllDietitians: builder.query({
      query: (params = {}) => ({ url: '/admin/dietitians', params }),
      transformResponse: (response) => response.data || [],
      providesTags: ['Admin'],
    }),

    // PUT /api/admin/dietitians/:id/approve
    approveDietitian: builder.mutation({
      query: ({ id, approve, reason }) => ({ url: `/admin/dietitians/${id}/approve`, method: 'PUT', body: { approve, reason } }),
      invalidatesTags: ['Admin'],
    }),

    // GET /api/admin/consultations?status=&date=
    getAllConsultations: builder.query({
      query: (params = {}) => ({ url: '/admin/consultations', params }),
      transformResponse: (response) => response.data || [],
      providesTags: ['Admin'],
    }),

    // GET /api/admin/demo-requests?status=
    getDemoRequests: builder.query({
      query: (params = {}) => ({ url: '/admin/demo-requests', params }),
      transformResponse: (response) => response.data || [],
      providesTags: ['Admin'],
    }),

    // PUT /api/admin/demo-requests/:id/review
    reviewDemoRequest: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/demo-requests/${id}/review`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Admin', 'Subscription'],
    }),
  }),
});

export const {
  useGetStatsQuery,
  useGetUsersQuery,
  useGetUserQuery,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useSetUserStatusMutation,
  useSetUserRoleMutation,
  useGetPendingDietitiansQuery,
  useGetAllDietitiansQuery,
  useApproveDietitianMutation,
  useGetAllConsultationsQuery,
  useGetDemoRequestsQuery,
  useReviewDemoRequestMutation,
} = adminApi;
