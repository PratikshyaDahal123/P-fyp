import { baseApi } from './baseApi';

export const aiInsightsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/ai-insights/nutrition?period=day|week|month
    getNutritionInsights: builder.query({
      query: (params = {}) => ({ url: '/ai-insights/nutrition', params }),
      providesTags: ['AIInsights'],
    }),

    // GET /api/ai-insights/meal-recommendations?period=week&mealType=breakfast
    getMealRecommendations: builder.query({
      query: (params = {}) => ({ url: '/ai-insights/meal-recommendations', params }),
      providesTags: ['AIInsights'],
    }),

    // GET /api/ai-insights/weekly-report
    getWeeklyReport: builder.query({
      query: () => '/ai-insights/weekly-report',
      providesTags: ['AIInsights'],
    }),

    // GET /api/ai-insights/quick-tip
    getQuickTip: builder.query({
      query: () => '/ai-insights/quick-tip',
      providesTags: ['AIInsights'],
    }),

    // POST /api/ai-insights/generate-meal-plan
    generateMealPlan: builder.mutation({
      query: (preferences) => ({
        url: '/ai-insights/generate-meal-plan',
        method: 'POST',
        body: preferences,
      }),
      invalidatesTags: ['AIInsights'],
    }),
  }),
});

export const {
  useGetNutritionInsightsQuery,
  useGetMealRecommendationsQuery,
  useGetWeeklyReportQuery,
  useGetQuickTipQuery,
  useGenerateMealPlanMutation,
} = aiInsightsApi;
