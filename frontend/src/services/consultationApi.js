import { baseApi } from './baseApi';

export const consultationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // POST /api/consultations  (user)
    bookConsultation: builder.mutation({
      query: (body) => ({ url: '/consultations', method: 'POST', body }),
      invalidatesTags: ['Consultation'],
    }),

    // GET /api/consultations  (user)
    getUserConsultations: builder.query({
      query: (params = {}) => ({ url: '/consultations', params }),
      providesTags: ['Consultation'],
    }),

    // GET /api/consultations/:id
    getConsultation: builder.query({
      query: (id) => `/consultations/${id}`,
      providesTags: (_, __, id) => [{ type: 'Consultation', id }],
    }),

    // PUT /api/consultations/:id/respond  (dietitian)
    respondToBooking: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/consultations/${id}/respond`, method: 'PUT', body }),
      invalidatesTags: ['Consultation'],
    }),

    // PUT /api/consultations/:id/complete  (dietitian)
    completeConsultation: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/consultations/${id}/complete`, method: 'PUT', body }),
      invalidatesTags: ['Consultation'],
    }),

    // PUT /api/consultations/:id/cancel
    cancelConsultation: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/consultations/${id}/cancel`, method: 'PUT', body }),
      invalidatesTags: ['Consultation'],
    }),

    // POST /api/consultations/:id/review  (user)
    submitReview: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/consultations/${id}/review`, method: 'POST', body }),
      invalidatesTags: ['Consultation', 'Dietitian'],
    }),
  }),
});

export const {
  useBookConsultationMutation,
  useGetUserConsultationsQuery,
  useGetConsultationQuery,
  useRespondToBookingMutation,
  useCompleteConsultationMutation,
  useCancelConsultationMutation,
  useSubmitReviewMutation,
} = consultationApi;
