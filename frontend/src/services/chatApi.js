import { baseApi } from './baseApi';

export const chatApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /api/chat/unread-counts
    getUnreadCounts: builder.query({
      query: () => '/chat/unread-counts',
      providesTags: ['Chat'],
    }),

    // GET /api/chat/:consultationId/messages
    getMessages: builder.query({
      query: (consultationId) => `/chat/${consultationId}/messages`,
      providesTags: (_, __, consultationId) => [{ type: 'Chat', id: consultationId }],
    }),

    // POST /api/chat/:consultationId/messages
    sendMessage: builder.mutation({
      query: ({ consultationId, ...body }) => ({
        url: `/chat/${consultationId}/messages`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_, __, { consultationId }) => [
        { type: 'Chat', id: consultationId },
        'Chat',
      ],
    }),

    // POST /api/chat/ai-assistant
    aiAssistant: builder.mutation({
      query: (body) => ({
        url: '/chat/ai-assistant',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetUnreadCountsQuery,
  useGetMessagesQuery,
  useSendMessageMutation,
  useAiAssistantMutation,
} = chatApi;
