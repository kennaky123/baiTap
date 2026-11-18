import axiosInstance from "./axiosInstance";
import { handleApiError } from "@/lib/utils";
import type {
  CommentItem,
  Conversation,
  Message,
  Post,
  SearchHistoryItem,
  User,
} from "@/types";

// User & Follow & Search API
export const fetchUserByIdApi = async (userId: string): Promise<User> => {
  try {
    return (await axiosInstance.get(`/api/users/${userId}`)).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const updateProfileApi = async (formData: FormData): Promise<User> => {
  try {
    return (
      await axiosInstance.patch(`/api/users/profile`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchSuggestedUsersApi = async (limit = 6): Promise<User[]> => {
  try {
    return (
      await axiosInstance.get(`/api/users/suggested`, { params: { limit } })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const followUserApi = async (userId: string): Promise<void> => {
  try {
    await axiosInstance.post(`/api/follow/${userId}/follow`);
  } catch (e) {
    throw handleApiError(e);
  }
};

export const unfollowUserApi = async (userId: string): Promise<void> => {
  try {
    await axiosInstance.delete(`/api/follow/${userId}/follow`);
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchFollowersApi = async (userId: string): Promise<User[]> => {
  try {
    return (await axiosInstance.get(`/api/follow/${userId}/followers`)).data
      .data.followers;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchFollowingApi = async (userId: string): Promise<User[]> => {
  try {
    return (await axiosInstance.get(`/api/follow/${userId}/following`)).data
      .data.following;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const searchUsersApi = async (q: string): Promise<User[]> => {
  try {
    return (await axiosInstance.get(`/api/users/search`, { params: { q } }))
      .data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const saveSearchHistoryApi = async (payload: {
  searchedUserId: string;
  searchQuery: string;
}): Promise<void> => {
  try {
    await axiosInstance.post(`/api/search-history`, payload);
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchSearchHistoryApi = async (
  limit = 20
): Promise<SearchHistoryItem[]> => {
  try {
    return (
      await axiosInstance.get(`/api/search-history`, { params: { limit } })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const deleteSearchHistoryItemApi = async (id: string): Promise<void> => {
  try {
    await axiosInstance.delete(`/api/search-history/${id}`);
  } catch (e) {
    throw handleApiError(e);
  }
};

export const clearAllSearchHistoryApi = async (): Promise<void> => {
  try {
    await axiosInstance.delete(`/api/search-history`);
  } catch (e) {
    throw handleApiError(e);
  }
};

// Auth API
export const loginApi = async (payload: {
  email: string;
  password: string;
}) => {
  try {
    return (await axiosInstance.post(`/api/auth/login`, payload)).data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const registerApi = async (payload: {
  email: string;
  username: string;
  fullName: string;
  password: string;
  confirmPassword: string;
}) => {
  try {
    return (await axiosInstance.post(`/api/auth/register`, payload)).data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const verifyEmailApi = async (token: string) => {
  try {
    const res = await axiosInstance.post(`/api/auth/verify-email/${token}`);
    if (!res.data.success) {
      throw { message: res.data.message || "Xác minh email thất bại" };
    }
    return res.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const resendVerificationEmailApi = async (payload: {
  email: string;
}) => {
  try {
    const res = await axiosInstance.post(
      `/api/auth/resend-verification-email`,
      payload
    );
    if (!res.data.success) {
      throw { message: res.data.message || "Gửi lại email xác minh thất bại" };
    }
    return res.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const getMyProfileApi = async () => {
  try {
    return (await axiosInstance.get(`/api/users/profile`)).data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const logoutApi = async () => {
  const refreshToken = localStorage.getItem("refresh_token");
  try {
    const res = await axiosInstance.post(`/api/auth/logout`, { refreshToken });
    if (!res.data.success) {
      throw { message: res.data.message || "Đăng xuất thất bại" };
    }
    return res.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const forgotPasswordApi = (email: string) =>
  axiosInstance.post(`/api/auth/forgot-password`, { email });

export const resetPasswordApi = (
  token: string,
  password: string,
  confirmPassword: string
) =>
  axiosInstance.post(`/api/auth/reset-password/${token}`, {
    password,
    confirmPassword,
  });

// Messages API
export const fetchConversationsApi = async (): Promise<Conversation[]> => {
  try {
    return (await axiosInstance.get(`/api/messages/conversations`)).data.data
      .conversations;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchOrCreateConversationApi = async (
  userId: string
): Promise<Conversation> => {
  try {
    return (
      await axiosInstance.post(`/api/messages/conversations`, { userId })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchMessagesApi = async (
  conversationId: string
): Promise<Message[]> => {
  try {
    return (
      await axiosInstance.get(
        `/api/messages/conversations/${conversationId}/messages`
      )
    ).data.data.messages;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const sendTextMessageApi = async (payload: {
  conversationId: string;
  recipientId: string;
  content: string;
}): Promise<Message> => {
  try {
    return (
      await axiosInstance.post(`/api/messages/messages`, {
        ...payload,
        messageType: "text",
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const sendImageMessageApi = async (payload: {
  conversationId: string;
  recipientId: string;
  image: File;
}): Promise<Message> => {
  try {
    const fd = new FormData();
    fd.append("conversationId", payload.conversationId);
    fd.append("recipientId", payload.recipientId);
    fd.append("messageType", "image");
    fd.append("image", payload.image);
    return (
      await axiosInstance.post(`/api/messages/messages`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const markMessageAsReadApi = async (
  messageId: string
): Promise<Message> => {
  try {
    return (await axiosInstance.put(`/api/messages/messages/${messageId}/read`))
      .data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchUnreadCountApi = async (): Promise<number> => {
  try {
    return (await axiosInstance.get(`/api/messages/unread-count`)).data.data
      .unreadCount;
  } catch (e) {
    throw handleApiError(e);
  }
};

// Posts API
export const fetchFeedPostsApi = async (
  offset = 0,
  limit = 10
): Promise<{ posts: Post[]; hasMore: boolean }> => {
  try {
    return (
      await axiosInstance.get(`/api/posts/feed`, {
        params: { offset, limit },
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchExplorePostsApi = async (
  offset = 0,
  limit = 10
): Promise<{ posts: Post[]; hasMore: boolean }> => {
  try {
    return (
      await axiosInstance.get(`/api/posts/explore`, {
        params: { offset, limit },
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchUserPostsApi = async (
  userId: string,
  filter = "all"
): Promise<Post[]> => {
  try {
    return (
      await axiosInstance.get(`/api/posts/user/${userId}`, {
        params: { filter },
      })
    ).data.data.posts;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchPostDetailApi = async (postId: string): Promise<Post> => {
  try {
    return (await axiosInstance.get(`/api/posts/${postId}`)).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const createPostApi = async (
  file: File,
  caption?: string
): Promise<Post> => {
  try {
    const fd = new FormData();
    fd.append("file", file);
    if (caption) fd.append("caption", caption);
    return (
      await axiosInstance.post(`/api/posts`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const updatePostCaptionApi = async (
  postId: string,
  caption: string
): Promise<Post> => {
  try {
    return (await axiosInstance.patch(`/api/posts/${postId}`, { caption })).data
      .data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const deletePostApi = async (postId: string): Promise<void> => {
  try {
    await axiosInstance.delete(`/api/posts/${postId}`);
  } catch (e) {
    throw handleApiError(e);
  }
};

export const toggleLikePostApi = async (postId: string): Promise<Post> => {
  try {
    return (await axiosInstance.post(`/api/posts/${postId}/like`)).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const savePostApi = async (postId: string): Promise<Post> => {
  try {
    return (await axiosInstance.post(`/api/posts/${postId}/save`)).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const unsavePostApi = async (postId: string): Promise<Post> => {
  try {
    return (await axiosInstance.delete(`/api/posts/${postId}/save`)).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

// Comments API
export const fetchPostCommentsApi = async (
  postId: string,
  limit: number
): Promise<CommentItem[]> => {
  try {
    return (
      await axiosInstance.get(`/api/posts/${postId}/comments?limit=${limit}`)
    ).data.data.comments;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const createPostCommentApi = async (
  postId: string,
  content: string,
  parentCommentId: string | null = null
): Promise<CommentItem> => {
  try {
    return (
      await axiosInstance.post(`/api/posts/${postId}/comments`, {
        content,
        parentCommentId,
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const fetchCommentRepliesApi = async (
  postId: string,
  commentId: string,
  limit = 5,
  offset = 0
): Promise<{ replies: CommentItem[]; hasMore: boolean }> => {
  try {
    return (
      await axiosInstance.get(
        `/api/posts/${postId}/comments/${commentId}/replies`,
        { params: { limit, offset } }
      )
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const createCommentReplyApi = async (
  postId: string,
  commentId: string,
  content: string
): Promise<CommentItem> => {
  try {
    return (
      await axiosInstance.post(
        `/api/posts/${postId}/comments/${commentId}/replies`,
        { content }
      )
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const deleteCommentApi = async (
  postId: string,
  commentId: string
): Promise<unknown> => {
  try {
    return (
      await axiosInstance.delete(`/api/posts/${postId}/comments/${commentId}`)
    ).data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const toggleLikeCommentApi = async (
  postId: string,
  commentId: string
): Promise<{ likes: number; isLiked: boolean }> => {
  try {
    return (
      await axiosInstance.post(
        `/api/posts/${postId}/comments/${commentId}/like`
      )
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};

export const updateCommentApi = async (
  postId: string,
  commentId: string,
  content: string
): Promise<CommentItem> => {
  try {
    return (
      await axiosInstance.patch(`/api/posts/${postId}/comments/${commentId}`, {
        content,
      })
    ).data.data;
  } catch (e) {
    throw handleApiError(e);
  }
};
