import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  fetchConversationsApi,
  fetchMessagesApi,
  fetchOrCreateConversationApi,
  fetchUnreadCountApi,
  markMessageAsReadApi,
  sendImageMessageApi,
  sendTextMessageApi,
} from "@/services/api";
import type { Conversation, Message } from "@/types";

interface MessageState {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  unreadCount: number;
  conversationsLoading: boolean;
  messagesLoading: boolean;
  typingUsers: Record<string, string[]>;
}

const initialState: MessageState = {
  conversations: [],
  currentConversation: null,
  messages: [],
  unreadCount: 0,
  conversationsLoading: false,
  messagesLoading: false,
  typingUsers: {},
};

export const fetchConversations = createAsyncThunk(
  "message/fetchConversations",
  async () => await fetchConversationsApi()
);

export const fetchOrCreateConversation = createAsyncThunk(
  "message/fetchOrCreateConversation",
  async (userId: string) => await fetchOrCreateConversationApi(userId)
);

export const fetchMessages = createAsyncThunk(
  "message/fetchMessages",
  async (conversationId: string) => await fetchMessagesApi(conversationId)
);

export const sendTextMessage = createAsyncThunk(
  "message/sendTextMessage",
  async (payload: {
    conversationId: string;
    recipientId: string;
    content: string;
  }) => await sendTextMessageApi(payload)
);

export const sendImageMessage = createAsyncThunk(
  "message/sendImageMessage",
  async (payload: {
    conversationId: string;
    recipientId: string;
    image: File;
  }) => await sendImageMessageApi(payload)
);

export const fetchUnreadCount = createAsyncThunk(
  "message/fetchUnreadCount",
  async () => await fetchUnreadCountApi()
);

export const markMessageAsRead = createAsyncThunk(
  "message/markMessageAsRead",
  async (messageId: string) => await markMessageAsReadApi(messageId)
);

const messageSlice = createSlice({
  name: "message",
  initialState,
  reducers: {
    setCurrentConversation(state, action: PayloadAction<Conversation | null>) {
      state.currentConversation = action.payload;
    },
    clearMessages(state) {
      state.messages = [];
    },
    clearUnreadForConversation(state, action: PayloadAction<string>) {
      const conv = state.conversations.find((c) => c._id === action.payload);
      if (conv) conv.unreadCount = 0;
    },
    pushMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
    },
    pushOptimisticMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
    },
    updateMessageStatus(
      state,
      action: PayloadAction<{ id: string; status: "sending" | "sent" | "failed" }>
    ) {
      const { id, status } = action.payload;
      const msg = state.messages.find((m) => m._id === id);
      if (msg) {
        msg.status = status;
        msg.optimistic = false;
      }
    },
    handleIncomingMessage(state, action: PayloadAction<Message>) {
      const msg = action.payload;
      if (state.currentConversation?._id === msg.conversationId) {
        state.messages.push(msg);
      }
      const conv = state.conversations.find((c) => c._id === msg.conversationId);
      if (conv) {
        conv.lastMessage = msg;
        conv.lastMessageAt = msg.createdAt;
        if (state.currentConversation?._id !== msg.conversationId) {
          conv.unreadCount += 1;
        }
      }
    },
    userTyping(
      state,
      action: PayloadAction<{ conversationId: string; userId: string }>
    ) {
      const { conversationId, userId } = action.payload;
      if (!state.typingUsers[conversationId]) {
        state.typingUsers[conversationId] = [];
      }
      if (!state.typingUsers[conversationId].includes(userId)) {
        state.typingUsers[conversationId].push(userId);
      }
    },
    userStopTyping(
      state,
      action: PayloadAction<{ conversationId: string; userId: string }>
    ) {
      const { conversationId, userId } = action.payload;
      state.typingUsers[conversationId] =
        state.typingUsers[conversationId]?.filter((id) => id !== userId) || [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.conversationsLoading = true;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversationsLoading = false;
        state.conversations = action.payload.map((conv) => {
          const existing = state.conversations.find((c) => c._id === conv._id);
          return existing
            ? {
                ...conv,
                lastMessage: existing.lastMessage ?? conv.lastMessage,
                unreadCount: existing.unreadCount ?? conv.unreadCount,
                lastMessageAt: existing.lastMessageAt ?? conv.lastMessageAt,
              }
            : conv;
        });
      })
      .addCase(fetchConversations.rejected, (state) => {
        state.conversationsLoading = false;
      })
      .addCase(fetchOrCreateConversation.fulfilled, (state, action) => {
        state.currentConversation = action.payload;
        if (!state.conversations.find((c) => c._id === action.payload._id)) {
          state.conversations.unshift(action.payload);
        }
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesLoading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        if (
          state.currentConversation &&
          state.currentConversation._id === action.meta.arg
        ) {
          state.messages = action.payload;
        }
        state.messagesLoading = false;
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.messagesLoading = false;
      })
      .addCase(sendTextMessage.fulfilled, (state, action) => {
        const msg = action.payload;
        if (state.currentConversation?._id === msg.conversationId) {
          state.messages.push(msg);
        }
        const conv = state.conversations.find(
          (c) => c._id === msg.conversationId
        );
        if (conv) {
          conv.lastMessage = msg;
          conv.lastMessageAt = msg.createdAt;
        } else {
          state.conversations.unshift({
            _id: msg.conversationId,
            participants: [],
            lastMessage: msg,
            lastMessageAt: msg.createdAt,
            unreadCount: 0,
          });
        }
      })
      .addCase(sendImageMessage.fulfilled, (state, action) => {
        const msg = action.payload;
        const opt = state.messages.find(
          (m) =>
            m.messageType === "image" &&
            m.optimistic &&
            m.status === "sending" &&
            m.conversationId === msg.conversationId
        );
        if (opt) {
          Object.assign(opt, { ...msg, optimistic: false, status: "sent" });
        } else {
          state.messages.push({ ...msg, status: "sent" });
        }
        const conv = state.conversations.find(
          (c) => c._id === msg.conversationId
        );
        if (conv) {
          conv.lastMessage = msg;
          conv.lastMessageAt = msg.createdAt;
        }
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(markMessageAsRead.fulfilled, (state, action) => {
        const { _id, isRead } = action.payload;
        const msg = state.messages.find((m) => m._id === _id);
        if (msg) msg.isRead = isRead;
      });
  },
});

export const {
  clearMessages,
  setCurrentConversation,
  pushMessage,
  pushOptimisticMessage,
  updateMessageStatus,
  clearUnreadForConversation,
  handleIncomingMessage,
  userTyping,
  userStopTyping,
} = messageSlice.actions;

export default messageSlice.reducer;
