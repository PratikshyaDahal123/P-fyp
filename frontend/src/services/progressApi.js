import { baseApi } from './baseApi';

export const progressApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/progress?startDate=&endDate=
    getProgressLogs: builder.query({
      query: (params = {}) => ({ url: '/progress', params }),
      providesTags: ['Progress'],
    }),

    // POST /api/progress
    addProgressLog: builder.mutation({
      query: (body) => ({ url: '/progress', method: 'POST', body }),
      invalidatesTags: ['Progress'],
    }),

    // DELETE /api/progress/:id
    deleteProgressLog: builder.mutation({
      query: (id) => ({ url: `/progress/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Progress'],
    }),
  }),
});

export const {
  useGetProgressLogsQuery,
  useAddProgressLogMutation,
  useDeleteProgressLogMutation,
} = progressApi;
