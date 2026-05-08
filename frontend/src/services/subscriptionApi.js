import { baseApi } from './baseApi';

export const subscriptionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/subscriptions/plans
    getPlans: builder.query({
      query: () => '/subscriptions/plans',
      providesTags: ['Subscription'],
    }),

    // GET /api/subscriptions/my-subscription
    getMySubscription: builder.query({
      query: () => '/subscriptions/my-subscription',
      providesTags: ['Subscription'],
    }),

    // POST /api/subscriptions/initiate-payment
    initiatePayment: builder.mutation({
      query: (body) => ({
        url: '/subscriptions/initiate-payment',
        method: 'POST',
        body,
      }),
    }),

    // POST /api/subscriptions/direct-upgrade (bypasses payment)
    directUpgrade: builder.mutation({
      query: (body) => ({
        url: '/subscriptions/direct-upgrade',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Subscription'],
    }),

    // POST /api/subscriptions/verify-payment
    verifyPayment: builder.mutation({
      query: (body) => ({
        url: '/subscriptions/verify-payment',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Subscription'],
    }),

    // POST /api/subscriptions/cancel
    cancelSubscription: builder.mutation({
      query: () => ({
        url: '/subscriptions/cancel',
        method: 'POST',
      }),
      invalidatesTags: ['Subscription'],
    }),

    // GET /api/subscriptions/check-feature/:feature
    checkFeature: builder.query({
      query: (feature) => `/subscriptions/check-feature/${feature}`,
      providesTags: ['Subscription'],
    }),

    // POST /api/subscriptions/request-demo
    requestDemo: builder.mutation({
      query: (body) => ({
        url: '/subscriptions/request-demo',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Subscription'],
    }),

    // GET /api/subscriptions/my-demo-request
    getMyDemoRequest: builder.query({
      query: () => '/subscriptions/my-demo-request',
      providesTags: ['Subscription'],
    }),
  }),
});

export const {
  useGetPlansQuery,
  useGetMySubscriptionQuery,
  useInitiatePaymentMutation,
  useDirectUpgradeMutation,
  useVerifyPaymentMutation,
  useCancelSubscriptionMutation,
  useCheckFeatureQuery,
  useRequestDemoMutation,
  useGetMyDemoRequestQuery,
} = subscriptionApi;
