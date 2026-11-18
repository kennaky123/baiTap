import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  clearAllSearchHistoryApi,
  deleteSearchHistoryItemApi,
  fetchFollowersApi,
  fetchFollowingApi,
  fetchSearchHistoryApi,
  fetchSuggestedUsersApi,
  fetchUserByIdApi,
  followUserApi,
  saveSearchHistoryApi,
  searchUsersApi,
  unfollowUserApi,
} from "@/services/api";
import type { SearchHistoryItem, User } from "@/types";

const markFollowing = (list: User[], userId: string) => {
  const u = list.find((item) => item._id === userId);
  if (u) {
    u.isFollowing = true;
    return true;
  }
  return false;
};

const markUnfollowing = (list: User[], userId: string) => {
  const u = list.find((item) => item._id === userId);
  if (u) {
    u.isFollowing = false;
    return true;
  }
  return false;
};

interface UsersState {
  suggestedUsers: User[];
  profileUser: User | null;
  followers: User[];
  following: User[];
  userLoading: boolean;
  profileLoading: boolean;
  followLoadingIds: string[];
  searchResult: User[];
  searchHistory: SearchHistoryItem[];
  searchLoading: boolean;
}

const initialState: UsersState = {
  suggestedUsers: [],
  profileUser: null,
  followers: [],
  following: [],
  userLoading: false,
  profileLoading: false,
  followLoadingIds: [],
  searchResult: [],
  searchHistory: [],
  searchLoading: false,
};

export const fetchProfileById = createAsyncThunk(
  "users/fetchProfileById",
  async (userId: string, { rejectWithValue }) => {
    try {
      return await fetchUserByIdApi(userId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchSuggested = createAsyncThunk(
  "users/fetchSuggested",
  async ({ limit = 6 }: { limit?: number }, { rejectWithValue }) => {
    try {
      return await fetchSuggestedUsersApi(limit);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const searchUsers = createAsyncThunk(
  "users/search",
  async (q: string) => await searchUsersApi(q)
);

export const saveSearchHistory = createAsyncThunk(
  "users/saveSearchHistory",
  async (
    payload: { searchedUserId: string; searchQuery: string },
    { rejectWithValue }
  ) => {
    try {
      await saveSearchHistoryApi(payload);
      return payload;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchSearchHistory = createAsyncThunk(
  "users/fetchSearchHistory",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchSearchHistoryApi();
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const deleteSearchHistoryItem = createAsyncThunk(
  "users/deleteSearchHistoryItem",
  async (id: string, { rejectWithValue }) => {
    try {
      await deleteSearchHistoryItemApi(id);
      return id;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const clearAllSearchHistory = createAsyncThunk(
  "users/clearAllSearchHistory",
  async (_, { rejectWithValue }) => {
    try {
      await clearAllSearchHistoryApi();
      return true;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const followUser = createAsyncThunk(
  "users/follow",
  async (payload: { targetUserId: string; authUserId?: string }) => {
    await followUserApi(payload.targetUserId);
    return payload;
  }
);

export const unfollowUser = createAsyncThunk(
  "users/unfollow",
  async (payload: { targetUserId: string; authUserId?: string }) => {
    await unfollowUserApi(payload.targetUserId);
    return payload;
  }
);

export const fetchFollowers = createAsyncThunk(
  "users/fetchFollowers",
  async (userId: string, { rejectWithValue }) => {
    try {
      return await fetchFollowersApi(userId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchFollowing = createAsyncThunk(
  "users/fetchFollowing",
  async (userId: string, { rejectWithValue }) => {
    try {
      return await fetchFollowingApi(userId);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

const userSlice = createSlice({
  name: "suggestedUsers",
  initialState,
  reducers: {
    clearSearch(state) {
      state.searchResult = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfileById.pending, (state) => {
        state.profileLoading = true;
        state.profileUser = null;
      })
      .addCase(fetchProfileById.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profileUser = action.payload;
      })
      .addCase(fetchProfileById.rejected, (state) => {
        state.profileLoading = false;
      })
      .addCase(fetchSuggested.pending, (state) => {
        state.userLoading = true;
      })
      .addCase(fetchSuggested.fulfilled, (state, action) => {
        state.userLoading = false;
        state.suggestedUsers = action.payload;
      })
      .addCase(fetchSuggested.rejected, (state) => {
        state.userLoading = false;
      })
      .addCase(fetchFollowers.pending, (state) => {
        state.userLoading = true;
      })
      .addCase(fetchFollowers.fulfilled, (state, action) => {
        state.userLoading = false;
        state.followers = action.payload;
      })
      .addCase(fetchFollowers.rejected, (state) => {
        state.userLoading = false;
      })
      .addCase(fetchFollowing.pending, (state) => {
        state.userLoading = true;
      })
      .addCase(fetchFollowing.fulfilled, (state, action) => {
        state.userLoading = false;
        state.following = action.payload;
      })
      .addCase(fetchFollowing.rejected, (state) => {
        state.userLoading = false;
      })
      .addCase(followUser.pending, (state, action) => {
        state.followLoadingIds.push(action.meta.arg.targetUserId);
      })
      .addCase(followUser.fulfilled, (state, action) => {
        const { targetUserId, authUserId } = action.payload;
        state.followLoadingIds = state.followLoadingIds.filter(
          (id) => id !== targetUserId
        );
        if (state.profileUser?._id === targetUserId) {
          state.profileUser.isFollowing = true;
          state.profileUser.followersCount =
            (state.profileUser.followersCount || 0) + 1;
        }
        if (authUserId && state.profileUser?._id === authUserId) {
          state.profileUser.followingCount =
            (state.profileUser.followingCount || 0) + 1;
        }
        markFollowing(state.suggestedUsers, targetUserId);
        markFollowing(state.followers, targetUserId);
        const found =
          state.followers.find((u) => u._id === targetUserId) ||
          state.suggestedUsers.find((u) => u._id === targetUserId) ||
          (state.profileUser?._id === targetUserId ? state.profileUser : null);
        if (found && !state.following.some((u) => u._id === targetUserId)) {
          state.following.push({ ...found, isFollowing: true });
        }
      })
      .addCase(followUser.rejected, (state, action) => {
        state.followLoadingIds = state.followLoadingIds.filter(
          (id) => id !== action.meta.arg.targetUserId
        );
      })
      .addCase(unfollowUser.pending, (state, action) => {
        state.followLoadingIds.push(action.meta.arg.targetUserId);
      })
      .addCase(unfollowUser.fulfilled, (state, action) => {
        const { targetUserId, authUserId } = action.payload;
        state.followLoadingIds = state.followLoadingIds.filter(
          (id) => id !== targetUserId
        );
        if (state.profileUser?._id === targetUserId) {
          state.profileUser.isFollowing = false;
          state.profileUser.followersCount = Math.max(
            0,
            (state.profileUser.followersCount || 1) - 1
          );
        }
        if (authUserId && state.profileUser?._id === authUserId) {
          state.profileUser.followingCount = Math.max(
            0,
            (state.profileUser.followingCount || 1) - 1
          );
        }
        markUnfollowing(state.suggestedUsers, targetUserId);
        markUnfollowing(state.followers, targetUserId);
        state.following = state.following.filter((u) => u._id !== targetUserId);
      })
      .addCase(unfollowUser.rejected, (state, action) => {
        state.followLoadingIds = state.followLoadingIds.filter(
          (id) => id !== action.meta.arg.targetUserId
        );
      })
      .addCase(searchUsers.pending, (state) => {
        state.searchLoading = true;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.searchLoading = false;
        state.searchResult = action.payload;
      })
      .addCase(searchUsers.rejected, (state) => {
        state.searchLoading = false;
      })
      .addCase(fetchSearchHistory.fulfilled, (state, action) => {
        state.searchHistory = action.payload;
      })
      .addCase(saveSearchHistory.fulfilled, (state, action) => {
        const { searchedUserId } = action.payload;
        state.searchHistory = state.searchHistory.filter(
          (item) => item.searchedUserId._id !== searchedUserId
        );
      })
      .addCase(deleteSearchHistoryItem.fulfilled, (state, action) => {
        const id = action.payload;
        state.searchHistory = state.searchHistory.filter(
          (item) => item._id !== id
        );
      })
      .addCase(clearAllSearchHistory.fulfilled, (state) => {
        state.searchHistory = [];
      });
  },
});

export const { clearSearch } = userSlice.actions;
export default userSlice.reducer;
