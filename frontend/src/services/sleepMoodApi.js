import { baseApi } from './baseApi';

export const sleepMoodApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/sleep-mood?date=
    getSleepMood: builder.query({
      query: (params = {}) => ({ url: '/sleep-mood', params }),
      providesTags: ['SleepMood'],
    }),

    // POST /api/sleep-mood/sleep
    logSleep: builder.mutation({
      query: (body) => ({ url: '/sleep-mood/sleep', method: 'POST', body }),
      invalidatesTags: ['SleepMood'],
    }),

    // POST /api/sleep-mood/mood
    logMood: builder.mutation({
      query: (body) => ({ url: '/sleep-mood/mood', method: 'POST', body }),
      invalidatesTags: ['SleepMood'],
    }),

    // DELETE /api/sleep-mood/:date/moods/:moodId
    deleteMood: builder.mutation({
      query: ({ date, moodId }) => ({ url: `/sleep-mood/${date}/moods/${moodId}`, method: 'DELETE' }),
      invalidatesTags: ['SleepMood'],
    }),

    // GET /api/sleep-mood/history?days=7
    getSleepMoodHistory: builder.query({
      query: (params = {}) => ({ url: '/sleep-mood/history', params }),
      providesTags: ['SleepMood'],
    }),
  }),
});

export const {
  useGetSleepMoodQuery,
  useLogSleepMutation,
  useLogMoodMutation,
  useDeleteMoodMutation,
  useGetSleepMoodHistoryQuery,
} = sleepMoodApi;
