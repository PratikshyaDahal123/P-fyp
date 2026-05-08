import { baseApi } from './baseApi';

export const lifestyleApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ── Water ──────────────────────────────────────────────────────────────

    // GET /api/lifestyle/water?date=
    getWater: builder.query({
      query: (params = {}) => ({ url: '/lifestyle/water', params }),
      providesTags: ['Water'],
    }),

    // POST /api/lifestyle/water
    addWater: builder.mutation({
      query: (body) => ({ url: '/lifestyle/water', method: 'POST', body }),
      invalidatesTags: ['Water'],
    }),

    // DELETE /api/lifestyle/water/:date/entries/:entryId
    deleteWaterEntry: builder.mutation({
      query: ({ date, entryId }) => ({ url: `/lifestyle/water/${date}/entries/${entryId}`, method: 'DELETE' }),
      invalidatesTags: ['Water'],
    }),

    // ── Activity ───────────────────────────────────────────────────────────

    // GET /api/lifestyle/activity?date=
    getActivity: builder.query({
      query: (params = {}) => ({ url: '/lifestyle/activity', params }),
      providesTags: ['Activity'],
    }),

    // POST /api/lifestyle/activity
    addActivity: builder.mutation({
      query: (body) => ({ url: '/lifestyle/activity', method: 'POST', body }),
      invalidatesTags: ['Activity'],
    }),

    // DELETE /api/lifestyle/activity/:date/activities/:activityId
    deleteActivity: builder.mutation({
      query: ({ date, activityId }) => ({ url: `/lifestyle/activity/${date}/activities/${activityId}`, method: 'DELETE' }),
      invalidatesTags: ['Activity'],
    }),

    // GET /api/lifestyle/notifications
    getNotifications: builder.query({
      query: () => '/lifestyle/notifications',
      providesTags: ['Water', 'Activity', 'FoodLog'],
    }),

    // GET /api/lifestyle/summary?days=7
    getLifestyleSummary: builder.query({
      query: (params = {}) => ({ url: '/lifestyle/summary', params }),
      providesTags: ['Water', 'Activity', 'FoodLog'],
    }),
  }),
});

export const {
  useGetWaterQuery,
  useAddWaterMutation,
  useDeleteWaterEntryMutation,
  useGetActivityQuery,
  useAddActivityMutation,
  useDeleteActivityMutation,
  useGetNotificationsQuery,
  useGetLifestyleSummaryQuery,
} = lifestyleApi;
