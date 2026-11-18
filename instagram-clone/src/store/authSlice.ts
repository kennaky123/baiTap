import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  forgotPasswordApi,
  getMyProfileApi,
  loginApi,
  logoutApi,
  registerApi,
  resetPasswordApi,
  updateProfileApi,
} from "@/services/api";
import type { ApiError, User } from "@/types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  error: string | null;
  isProfileUpdated: boolean;
  authLoading: boolean;
  loginLoading: boolean;
  registerLoading: boolean;
  updateLoading: boolean;
  forgotLoading: boolean;
  forgotSuccess: boolean;
  resetLoading: boolean;
  resetSuccess: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  error: null,
  isProfileUpdated: false,
  authLoading: false,
  loginLoading: false,
  registerLoading: false,
  updateLoading: false,
  forgotLoading: false,
  forgotSuccess: false,
  resetLoading: false,
  resetSuccess: false,
};

export const loginUser = createAsyncThunk(
  "auth/login",
  async (
    payload: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      return await loginApi(payload);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (
    payload: {
      email: string;
      username: string;
      fullName: string;
      password: string;
      confirmPassword: string;
    },
    { rejectWithValue }
  ) => {
    try {
      await registerApi(payload);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const getProfile = createAsyncThunk(
  "auth/getProfile",
  async (_, { rejectWithValue }) => {
    try {
      return (await getMyProfileApi()).data;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (formData: FormData, { rejectWithValue }) => {
    try {
      return await updateProfileApi(formData);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await logoutApi();
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const initAuth = createAsyncThunk(
  "auth/initAuth",
  async (_, { dispatch, rejectWithValue }) => {
    if (!localStorage.getItem("access_token")) {
      return rejectWithValue({ message: "NO_TOKEN" });
    }
    try {
      return await dispatch(getProfile()).unwrap();
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (email: string, { rejectWithValue }) => {
    try {
      return (await forgotPasswordApi(email)).data.message;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (
    payload: { token: string; password: string; confirmPassword: string },
    { rejectWithValue }
  ) => {
    try {
      return (
        await resetPasswordApi(
          payload.token,
          payload.password,
          payload.confirmPassword
        )
      ).data.message;
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    resetProfileUpdated: (state) => {
      state.isProfileUpdated = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initAuth.pending, (state) => {
        state.isInitialized = false;
      })
      .addCase(initAuth.fulfilled, (state) => {
        state.isAuthenticated = true;
        state.isInitialized = true;
      })
      .addCase(initAuth.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
      })
      .addCase(registerUser.pending, (state) => {
        state.registerLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.registerLoading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.registerLoading = false;
        state.error =
          (action.payload as ApiError)?.message ?? "Đăng ký thất bại";
      })
      .addCase(loginUser.pending, (state) => {
        state.loginLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loginLoading = false;
        state.isAuthenticated = true;
        state.isInitialized = true;
        const { user, tokens } = action.payload.data;
        state.user = user;
        localStorage.setItem("access_token", tokens.accessToken);
        localStorage.setItem("refresh_token", tokens.refreshToken);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loginLoading = false;
        state.isInitialized = true;
        state.error =
          (action.payload as ApiError)?.message ?? "Đăng nhập thất bại";
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(updateProfile.pending, (state) => {
        state.updateLoading = true;
        state.error = null;
        state.isProfileUpdated = false;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.updateLoading = false;
        state.user = action.payload;
        state.isProfileUpdated = true;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.updateLoading = false;
        state.error =
          (action.payload as ApiError)?.message ??
          "Cập nhật thông tin thất bại";
      })
      .addCase(logoutUser.pending, (state) => {
        state.authLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.authLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
      })
      .addCase(logoutUser.rejected, (state) => {
        state.authLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
      })
      .addCase(forgotPassword.pending, (state) => {
        state.forgotLoading = true;
        state.error = null;
        state.forgotSuccess = false;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.forgotLoading = false;
        state.forgotSuccess = true;
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.forgotLoading = false;
        state.error =
          (action.payload as ApiError)?.message || "Có lỗi xảy ra";
      })
      .addCase(resetPassword.pending, (state) => {
        state.resetLoading = true;
        state.error = null;
        state.resetSuccess = false;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.resetLoading = false;
        state.resetSuccess = true;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.resetLoading = false;
        state.error =
          (action.payload as ApiError)?.message || "Reset mật khẩu thất bại";
      });
  },
});

export const { clearAuthError, resetProfileUpdated } = authSlice.actions;
export default authSlice.reducer;
