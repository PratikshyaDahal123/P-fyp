import { baseApi } from './baseApi';

export const foodRecognitionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/food-recognition/health  (public)
    mlHealth: builder.query({
      query: () => '/food-recognition/health',
    }),

    // GET /api/food-recognition/categories  (public)
    getCategories: builder.query({
      query: () => '/food-recognition/categories',
    }),

    // POST /api/food-recognition/predict  (protected, multipart/form-data)
    predictFood: builder.mutation({
      query: (formData) => ({
        url: '/food-recognition/predict',
        method: 'POST',
        body: formData,
        // Don't set Content-Type — browser sets it automatically with boundary for FormData
        formData: true,
      }),
    }),
  }),
});

export const {
  useMlHealthQuery,
  useGetCategoriesQuery,
  usePredictFoodMutation,
} = foodRecognitionApi;
