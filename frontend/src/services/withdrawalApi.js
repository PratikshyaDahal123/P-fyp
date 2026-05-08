import { baseApi } from './baseApi';

export const withdrawalApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/withdrawals/my-withdrawals (Dietitian)
    getMyWithdrawals: builder.query({
      query: () => '/withdrawals/my-withdrawals',
      providesTags: ['Withdrawal'],
    }),

    // POST /api/withdrawals (Dietitian)
    createWithdrawal: builder.mutation({
      query: (body) => ({
        url: '/withdrawals',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Withdrawal'],
    }),

    // GET /api/withdrawals (Admin)
    getAllWithdrawals: builder.query({
      query: (params = {}) => ({
        url: '/withdrawals',
        params,
      }),
      providesTags: ['Withdrawal'],
    }),

    // PUT /api/withdrawals/:id/status (Admin)
    updateWithdrawalStatus: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/withdrawals/${id}/status`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Withdrawal'],
    }),

    // GET /api/withdrawals/:id
    getWithdrawal: builder.query({
      query: (id) => `/withdrawals/${id}`,
      providesTags: (_, __, id) => [{ type: 'Withdrawal', id }],
    }),
  }),
});

export const {
  useGetMyWithdrawalsQuery,
  useCreateWithdrawalMutation,
  useGetAllWithdrawalsQuery,
  useUpdateWithdrawalStatusMutation,
  useGetWithdrawalQuery,
} = withdrawalApi;
