import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  createCommentReplyApi,
  createPostCommentApi,
  deleteCommentApi,
  fetchCommentRepliesApi,
  fetchPostCommentsApi,
  toggleLikeCommentApi,
  updateCommentApi,
} from "@/services/api";
import type { CommentItem } from "@/types";
import type { RootState } from "./index";

interface CommentsState {
  comments: CommentItem[];
  listLoading: boolean;
  hasMore: boolean;
  limit: number;
  createLoading: boolean;
  deleteLoading: boolean;
}

const initialState: CommentsState = {
  comments: [],
  listLoading: false,
  hasMore: true,
  limit: 10,
  createLoading: false,
  deleteLoading: false,
};

export const fetchPostComments = createAsyncThunk(
  "comments/fetchPostComments",
  async ({ postId }: { postId: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const { limit } = state.comments;
      const userId = state.auth.user?._id;
      const comments = await fetchPostCommentsApi(postId, limit);
      return comments.map((c) => ({
        ...c,
        isLiked: userId ? c.likedBy?.includes(userId) : false,
      }));
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const createPostComment = createAsyncThunk(
  "comments/createPostComment",
  async (
    payload: {
      postId: string;
      content: string;
      parentCommentId?: string | null;
    },
    { rejectWithValue }
  ) => {
    try {
      return await createPostCommentApi(
        payload.postId,
        payload.content,
        payload.parentCommentId ?? null
      );
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const toggleLikeComment = createAsyncThunk(
  "comments/toggleLike",
  async (
    { postId, commentId }: { postId: string; commentId: string },
    { rejectWithValue }
  ) => {
    try {
      return await toggleLikeCommentApi(postId, commentId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchReplies = createAsyncThunk(
  "comments/fetchReplies",
  async (
    { postId, commentId }: { postId: string; commentId: string },
    { getState, rejectWithValue }
  ) => {
    try {
      const state = getState() as RootState;
      const userId = state.auth.user?._id;
      const comment = state.comments.comments.find((c) => c._id === commentId);
      const res = await fetchCommentRepliesApi(
        postId,
        commentId,
        comment?.repliesLimit ?? 5,
        comment?.repliesOffset ?? 0
      );
      return {
        commentId,
        replies: res.replies.map((r) => ({
          ...r,
          isLiked: userId ? r.likedBy?.includes(userId) : false,
        })),
        hasMore: res.hasMore,
      };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const createReply = createAsyncThunk(
  "comments/createReply",
  async (
    payload: { postId: string; commentId: string; content: string },
    { rejectWithValue }
  ) => {
    try {
      return await createCommentReplyApi(
        payload.postId,
        payload.commentId,
        payload.content
      );
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const updateComment = createAsyncThunk(
  "comments/updateComment",
  async (
    payload: { postId: string; commentId: string; content: string },
    { rejectWithValue }
  ) => {
    try {
      return await updateCommentApi(
        payload.postId,
        payload.commentId,
        payload.content
      );
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const deleteComment = createAsyncThunk(
  "comments/deleteComment",
  async (
    { postId, commentId }: { postId: string; commentId: string },
    { rejectWithValue }
  ) => {
    try {
      await deleteCommentApi(postId, commentId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

const commentSlice = createSlice({
  name: "comments",
  initialState,
  reducers: {
    clearComments: () => initialState,
    increaseLimit: (state, action: PayloadAction<number>) => {
      state.limit += action.payload;
    },
    toggleHideReplies: (state, action: PayloadAction<string>) => {
      const comment = state.comments.find((c) => c._id === action.payload);
      if (comment) {
        comment.repliesVisible = false;
        comment.replies = [];
        comment.repliesOffset = 0;
        comment.repliesHasMore = true;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPostComments.pending, (state) => {
        state.listLoading = true;
      })
      .addCase(fetchPostComments.fulfilled, (state, action) => {
        state.listLoading = false;
        state.hasMore = action.payload.length === state.limit;
        state.comments = action.payload.map((c) => ({
          ...c,
          replies: [],
          repliesLoading: false,
          repliesVisible: false,
          repliesOffset: 0,
          repliesLimit: 5,
          repliesHasMore: (c.replies?.length ?? 0) > 0,
        }));
      })
      .addCase(fetchPostComments.rejected, (state) => {
        state.listLoading = false;
      })
      .addCase(createPostComment.pending, (state) => {
        state.createLoading = true;
      })
      .addCase(createPostComment.fulfilled, (state, action) => {
        state.createLoading = false;
        state.comments.unshift({
          ...action.payload,
          replies: [],
          repliesVisible: false,
          repliesOffset: 0,
          repliesLimit: 5,
          repliesHasMore: false,
          replyCreating: false,
        });
      })
      .addCase(createPostComment.rejected, (state) => {
        state.createLoading = false;
      })
      .addCase(toggleLikeComment.pending, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.likeLoading = true;
      })
      .addCase(toggleLikeComment.fulfilled, (state, action) => {
        const { commentId } = action.meta.arg;
        const { likes, isLiked } = action.payload;
        const c = state.comments.find((item) => item._id === commentId);
        if (c) {
          c.likes = likes;
          c.isLiked = isLiked;
          c.likeLoading = false;
        }
      })
      .addCase(toggleLikeComment.rejected, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.likeLoading = false;
      })
      .addCase(fetchReplies.pending, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.repliesLoading = true;
      })
      .addCase(fetchReplies.fulfilled, (state, action) => {
        const { commentId, replies, hasMore } = action.payload;
        const c = state.comments.find((item) => item._id === commentId);
        if (c) {
          c.replies.unshift(...replies);
          c.repliesVisible = true;
          c.repliesHasMore = hasMore;
          c.repliesOffset = (c.repliesOffset ?? 0) + replies.length;
          c.repliesLoading = false;
        }
      })
      .addCase(fetchReplies.rejected, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.repliesLoading = false;
      })
      .addCase(createReply.pending, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.replyCreating = true;
      })
      .addCase(createReply.fulfilled, (state, action) => {
        const reply = action.payload;
        const c = state.comments.find(
          (item) => item._id === reply.parentCommentId
        );
        if (c) {
          c.replyCreating = false;
          c.repliesVisible = true;
          c.replies.unshift(reply);
          c.repliesOffset = (c.repliesOffset ?? 0) + 1;
        }
      })
      .addCase(createReply.rejected, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.replyCreating = false;
      })
      .addCase(updateComment.pending, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.updateLoading = true;
      })
      .addCase(updateComment.fulfilled, (state, action) => {
        const updated = action.payload;
        const c = state.comments.find((item) => item._id === updated._id);
        if (c) {
          c.content = updated.content;
          c.updateLoading = false;
        }
      })
      .addCase(updateComment.rejected, (state, action) => {
        const c = state.comments.find(
          (item) => item._id === action.meta.arg.commentId
        );
        if (c) c.updateLoading = false;
      })
      .addCase(deleteComment.pending, (state) => {
        state.deleteLoading = true;
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        const { commentId } = action.meta.arg;
        state.comments = state.comments.filter((c) => c._id !== commentId);
        state.deleteLoading = false;
      })
      .addCase(deleteComment.rejected, (state) => {
        state.deleteLoading = false;
      });
  },
});

export const { clearComments, increaseLimit, toggleHideReplies } =
  commentSlice.actions;
export default commentSlice.reducer;
