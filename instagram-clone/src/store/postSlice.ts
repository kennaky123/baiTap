import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createPostApi,
  deletePostApi,
  fetchExplorePostsApi,
  fetchFeedPostsApi,
  savePostApi,
  toggleLikePostApi,
  unsavePostApi,
  updatePostCaptionApi,
} from "@/services/api";
import type { Post, User } from "@/types";
import type { RootState } from "./index";

interface PostsState {
  posts: Post[];
  postLoading: boolean;
  createLoading: boolean;
  updateLoading: boolean;
  deleteLoading: boolean;
  deletedPostId: string | null;
  hasMore: boolean;
  offset: number;
  limit: number;
  isFirstLoad: boolean;
  explorePosts: Post[];
  exploreOffset: number;
  exploreHasMore: boolean;
  exploreLoading: boolean;
  exploreFirstLoad: boolean;
}

const initialState: PostsState = {
  posts: [],
  postLoading: false,
  createLoading: false,
  updateLoading: false,
  deleteLoading: false,
  deletedPostId: null,
  hasMore: true,
  offset: 0,
  limit: 10,
  isFirstLoad: true,
  explorePosts: [],
  exploreOffset: 0,
  exploreHasMore: true,
  exploreLoading: false,
  exploreFirstLoad: true,
};

export const fetchNewsfeed = createAsyncThunk(
  "posts/fetchNewsfeed",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { offset, limit } = (getState() as RootState).posts;
      const res = await fetchFeedPostsApi(offset, limit);
      return {
        posts: res.posts,
        hasMore: res.hasMore,
        offset: offset + res.posts.length,
      };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchExplorePosts = createAsyncThunk(
  "posts/fetchExplorePosts",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { exploreOffset, limit } = (getState() as RootState).posts;
      const res = await fetchExplorePostsApi(exploreOffset, limit);
      return {
        posts: res.posts,
        hasMore: res.hasMore,
        offset: exploreOffset + res.posts.length,
      };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const createPost = createAsyncThunk(
  "posts/createPost",
  async (
    { file, caption }: { file: File; caption?: string },
    { getState, rejectWithValue }
  ) => {
    try {
      const post = await createPostApi(file, caption);
      const user = (getState() as RootState).auth.user;
      if (user) {
        return {
          ...post,
          userId: {
            _id: user._id,
            username: user.username,
            fullName: user.fullName,
            profilePicture: user.profilePicture,
          } as User,
        };
      }
      return post;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const updatePostCaption = createAsyncThunk(
  "posts/updatePostCaption",
  async (
    { postId, caption }: { postId: string; caption: string },
    { rejectWithValue }
  ) => {
    try {
      const updated = await updatePostCaptionApi(postId, caption);
      return {
        postId: updated._id,
        caption: updated.caption,
        updatedAt: updated.updatedAt,
      };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const deletePost = createAsyncThunk(
  "posts/deletePost",
  async (postId: string, { rejectWithValue }) => {
    try {
      await deletePostApi(postId);
      return postId;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const toggleLikePost = createAsyncThunk(
  "posts/toggleLike",
  async (postId: string, { rejectWithValue }) => {
    try {
      return await toggleLikePostApi(postId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const toggleSavePost = createAsyncThunk(
  "posts/toggleSave",
  async (postId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const target =
        state.postDetail.post ??
        state.posts.posts.find((p) => p._id === postId);
      if (!target) throw { message: "Post not found" };
      const res = target.isSaved
        ? await unsavePostApi(postId)
        : await savePostApi(postId);
      return { ...res, isSaved: !target.isSaved };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

const postSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    resetDeletedPostId: (state) => {
      state.deletedPostId = null;
    },
    resetNewsFeed: (state) => {
      state.posts = [];
      state.offset = 0;
      state.hasMore = true;
      state.isFirstLoad = true;
      state.postLoading = false;
    },
    resetExplore: (state) => {
      state.explorePosts = [];
      state.exploreOffset = 0;
      state.exploreHasMore = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNewsfeed.pending, (state) => {
        if (state.isFirstLoad) state.postLoading = true;
      })
      .addCase(fetchNewsfeed.fulfilled, (state, action) => {
        const existingIds = new Set(state.posts.map((p) => p._id));
        const newPosts = action.payload.posts.filter(
          (p) => !existingIds.has(p._id)
        );
        state.posts.push(...newPosts);
        state.hasMore = action.payload.hasMore;
        state.offset = action.payload.offset;
        state.postLoading = false;
        state.isFirstLoad = false;
      })
      .addCase(fetchNewsfeed.rejected, (state) => {
        state.postLoading = false;
        state.isFirstLoad = false;
      })
      .addCase(fetchExplorePosts.pending, (state) => {
        if (state.exploreFirstLoad) state.exploreLoading = true;
      })
      .addCase(fetchExplorePosts.fulfilled, (state, action) => {
        const existingIds = new Set(state.explorePosts.map((p) => p._id));
        const newPosts = action.payload.posts.filter(
          (p) => !existingIds.has(p._id)
        );
        state.explorePosts.push(...newPosts);
        state.exploreHasMore = action.payload.hasMore;
        state.exploreOffset = action.payload.offset;
        state.exploreLoading = false;
        state.exploreFirstLoad = false;
      })
      .addCase(fetchExplorePosts.rejected, (state) => {
        state.exploreLoading = false;
        state.exploreFirstLoad = false;
      })
      .addCase(toggleLikePost.fulfilled, (state, action) => {
        const updated = action.payload;
        const post = state.posts.find((p) => p._id === updated._id);
        if (post) {
          Object.assign(post, { ...updated, userId: post.userId });
        }
      })
      .addCase(toggleSavePost.fulfilled, (state, action) => {
        const updated = action.payload;
        const post = state.posts.find((p) => p._id === updated._id);
        if (post) {
          Object.assign(post, { ...updated, userId: post.userId });
        }
      })
      .addCase(createPost.pending, (state) => {
        state.createLoading = true;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.createLoading = false;
        state.posts.unshift(action.payload);
      })
      .addCase(createPost.rejected, (state) => {
        state.createLoading = false;
      })
      .addCase(updatePostCaption.pending, (state) => {
        state.updateLoading = true;
      })
      .addCase(updatePostCaption.fulfilled, (state, action) => {
        state.updateLoading = false;
        const { postId, caption, updatedAt } = action.payload;
        const post = state.posts.find((p) => p._id === postId);
        if (post) {
          post.caption = caption;
          post.updatedAt = updatedAt;
        }
      })
      .addCase(updatePostCaption.rejected, (state) => {
        state.updateLoading = false;
      })
      .addCase(deletePost.pending, (state) => {
        state.deleteLoading = true;
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.deleteLoading = false;
        state.deletedPostId = action.payload;
        state.posts = state.posts.filter((p) => p._id !== action.payload);
      })
      .addCase(deletePost.rejected, (state) => {
        state.deleteLoading = false;
      });
  },
});

export const { resetDeletedPostId, resetNewsFeed, resetExplore } =
  postSlice.actions;
export default postSlice.reducer;
