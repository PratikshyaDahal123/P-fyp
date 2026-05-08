import { baseApi } from './baseApi';

export const nutritionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/nutrition/summary?date=
    getNutritionSummary: builder.query({
      query: (params = {}) => ({ url: '/nutrition/summary', params }),
      providesTags: ['Nutrition'],
    }),

    // GET /api/nutrition/breakdown?startDate=&endDate=
    getNutritionBreakdown: builder.query({
      query: (params = {}) => ({ url: '/nutrition/breakdown', params }),
      providesTags: ['Nutrition'],
    }),

    // GET /api/nutrition/recommendations
    getNutritionRecommendations: builder.query({
      query: () => '/nutrition/recommendations',
      providesTags: ['Nutrition'],
    }),

    // GET /api/nutrition/alerts?date=
    getNutrientAlerts: builder.query({
      query: (params = {}) => ({ url: '/nutrition/alerts', params }),
      providesTags: ['Nutrition'],
    }),

    // GET /api/nutrition/grocery-suggestions
    getGrocerySuggestions: builder.query({
      query: () => '/nutrition/grocery-suggestions',
      providesTags: ['Nutrition'],
    }),

    // GET /api/nutrition/adaptive-recommendations
    getAdaptiveRecommendations: builder.query({
      query: () => '/nutrition/adaptive-recommendations',
      providesTags: ['Nutrition'],
    }),
  }),
});

export const {
  useGetNutritionSummaryQuery,
  useGetNutritionBreakdownQuery,
  useGetNutritionRecommendationsQuery,
  useGetNutrientAlertsQuery,
  useGetGrocerySuggestionsQuery,
  useGetAdaptiveRecommendationsQuery,
} = nutritionApi;
