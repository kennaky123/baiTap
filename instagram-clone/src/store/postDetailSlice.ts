import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchPostDetailApi } from "@/services/api";
import {
  deletePost,
  toggleLikePost,
  toggleSavePost,
  updatePostCaption,
} from "./postSlice";
import type { Post } from "@/types";
import type { RootState } from "./index";

interface PostDetailState {
  post: Post | null;
  postDetailLoading: boolean;
}

const initialState: PostDetailState = {
  post: null,
  postDetailLoading: false,
};

export const fetchPostDetail = createAsyncThunk(
  "postDetail/fetchPostDetail",
  async (postId: string, { getState, rejectWithValue }) => {
    try {
      const post = await fetchPostDetailApi(postId);
      const userId = (getState() as RootState).auth.user?._id;
      return {
        ...post,
        isLiked: userId ? post.likedBy?.includes(userId) : false,
        isSaved: userId ? post.savedBy?.includes(userId) : false,
      };
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

const postDetailSlice = createSlice({
  name: "postDetail",
  initialState,
  reducers: {
    clearPostDetail: (state) => {
      state.post = null;
      state.postDetailLoading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPostDetail.pending, (state) => {
        state.postDetailLoading = true;
      })
      .addCase(fetchPostDetail.fulfilled, (state, action) => {
        state.post = action.payload;
        state.postDetailLoading = false;
      })
      .addCase(fetchPostDetail.rejected, (state) => {
        state.postDetailLoading = false;
      })
      .addCase(updatePostCaption.fulfilled, (state, action) => {
        if (state.post && state.post._id === action.payload.postId) {
          state.post.caption = action.payload.caption;
          state.post.updatedAt = action.payload.updatedAt;
        }
      })
      .addCase(toggleLikePost.fulfilled, (state, action) => {
        if (state.post && state.post._id === action.payload._id) {
          state.post.likes = action.payload.likes;
          state.post.isLiked = action.payload.isLiked;
          state.post.likedBy = action.payload.likedBy;
        }
      })
      .addCase(toggleSavePost.fulfilled, (state, action) => {
        if (state.post && state.post._id === action.payload._id) {
          state.post.isSaved = action.payload.isSaved;
          state.post.savedBy = action.payload.savedBy;
        }
      })
      .addCase(deletePost.fulfilled, (state) => {
        state.post = null;
        state.postDetailLoading = false;
      });
  },
});

export const { clearPostDetail } = postDetailSlice.actions;
export default postDetailSlice.reducer;
