import { baseApi } from './baseApi';

export const foodLogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/food-logs?date=
    getFoodLog: builder.query({
      query: (params = {}) => ({ url: '/food-logs', params }),
      providesTags: ['FoodLog'],
    }),

    // GET /api/food-logs/range?startDate=&endDate=
    getFoodLogRange: builder.query({
      query: (params) => ({ url: '/food-logs/range', params }),
      providesTags: ['FoodLog'],
    }),

    // POST /api/food-logs/:date/meals
    addMeal: builder.mutation({
      query: ({ date, ...body }) => ({ url: `/food-logs/${date}/meals`, method: 'POST', body }),
      invalidatesTags: ['FoodLog', 'Nutrition'],
    }),

    // PUT /api/food-logs/:date/meals/:mealId
    updateMeal: builder.mutation({
      query: ({ date, mealId, ...body }) => ({ url: `/food-logs/${date}/meals/${mealId}`, method: 'PUT', body }),
      invalidatesTags: ['FoodLog', 'Nutrition'],
    }),

    // DELETE /api/food-logs/:date/meals/:mealId
    deleteMeal: builder.mutation({
      query: ({ date, mealId }) => ({ url: `/food-logs/${date}/meals/${mealId}`, method: 'DELETE' }),
      invalidatesTags: ['FoodLog', 'Nutrition'],
    }),
  }),
});

export const {
  useGetFoodLogQuery,
  useGetFoodLogRangeQuery,
  useAddMealMutation,
  useUpdateMealMutation,
  useDeleteMealMutation,
} = foodLogApi;
