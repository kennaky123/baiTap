import { configureStore } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";
import authReducer from "./authSlice";
import postReducer from "./postSlice";
import modalReducer from "./modalSlice";
import userReducer from "./userSlice";
import postDetailReducer from "./postDetailSlice";
import commentReducer from "./commentSlice";
import messageReducer from "./messageSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    posts: postReducer,
    modals: modalReducer,
    users: userReducer,
    postDetail: postDetailReducer,
    comments: commentReducer,
    messages: messageReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
