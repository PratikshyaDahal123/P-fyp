import { baseApi } from './baseApi';

export const dietitianApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/dietitians  (public)
    getDietitians: builder.query({
      query: (params = {}) => ({ url: '/dietitians', params }),
      providesTags: ['Dietitian'],
    }),

    // GET /api/dietitians/:id  (public)
    getDietitian: builder.query({
      query: (id) => `/dietitians/${id}`,
      providesTags: (_, __, id) => [{ type: 'Dietitian', id }],
    }),

    // PUT /api/dietitians/profile  (dietitian only)
    updateDietitianProfile: builder.mutation({
      query: (body) => ({ url: '/dietitians/profile', method: 'PUT', body }),
      invalidatesTags: ['Dietitian'],
    }),

    // GET /api/dietitians/my-consultations  (dietitian only)
    getMyConsultations: builder.query({
      query: (params = {}) => ({ url: '/dietitians/my-consultations', params }),
      providesTags: ['Consultation'],
    }),
  }),
});

export const {
  useGetDietitiansQuery,
  useGetDietitianQuery,
  useUpdateDietitianProfileMutation,
  useGetMyConsultationsQuery,
} = dietitianApi;
