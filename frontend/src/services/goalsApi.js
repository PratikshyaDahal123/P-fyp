import { baseApi } from './baseApi';

export const goalsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ── Health Goals ───────────────────────────────────────────────────────
    getGoals: builder.query({
      query: () => '/goals',
      providesTags: ['Goals'],
    }),

    createGoal: builder.mutation({
      query: (body) => ({ url: '/goals', method: 'POST', body }),
      invalidatesTags: ['Goals'],
    }),

    updateGoal: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/goals/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Goals'],
    }),

    deleteGoal: builder.mutation({
      query: (id) => ({ url: `/goals/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Goals'],
    }),

    // ── Achievements ───────────────────────────────────────────────────────
    getAchievements: builder.query({
      query: () => '/goals/achievements',
      providesTags: ['Goals', 'FoodLog', 'Water', 'Activity', 'SleepMood'],
    }),

    // ── Reminders ──────────────────────────────────────────────────────────
    getReminders: builder.query({
      query: () => '/goals/reminders',
      providesTags: ['Goals', 'FoodLog', 'Water', 'Activity', 'SleepMood'],
    }),
  }),
});

export const {
  useGetGoalsQuery,
  useCreateGoalMutation,
  useUpdateGoalMutation,
  useDeleteGoalMutation,
  useGetAchievementsQuery,
  useGetRemindersQuery,
} = goalsApi;
