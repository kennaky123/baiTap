import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/store";
import { initAuth } from "@/store/authSlice";
import {
  fetchConversations,
  handleIncomingMessage,
  userStopTyping,
  userTyping,
} from "@/store/messageSlice";
import {
  connectSocket,
  disconnectSocket,
  offNewMessage,
  offUserStopTyping,
  offUserTyping,
  onNewMessage,
  onUserStopTyping,
  onUserTyping,
} from "@/services/socket";
import {
  ForgotPasswordPage,
  LoginPage,
  ProtectedRoute,
  ResetPasswordPage,
  VerifyEmailNoticePage,
  VerifyEmailTokenPage,
} from "@/pages/AuthPages";
import {
  ChatPlaceholderPage,
  DirectChatPage,
  EditProfilePage,
  ExplorePage,
  ExplorePeoplePage,
  HomePage,
  MainLayout,
  UserProfilePage,
} from "@/pages/MainPages";
import type { Message } from "@/types";

function useSocketEvents(isAuthenticated: boolean) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }
    const token = localStorage.getItem("access_token");
    if (token) {
      connectSocket(token);
      dispatch(fetchConversations());
      return () => {
        disconnectSocket();
      };
    }
  }, [isAuthenticated, dispatch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const handleNew = (msg: Message) => {
      dispatch(handleIncomingMessage(msg));
    };
    onNewMessage(handleNew);
    return () => offNewMessage(handleNew);
  }, [isAuthenticated, dispatch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const handleTyping = ({
      conversationId,
      userId,
    }: {
      conversationId: string;
      userId: string;
    }) => {
      dispatch(userTyping({ conversationId, userId }));
    };
    const handleStopTyping = ({
      conversationId,
      userId,
    }: {
      conversationId: string;
      userId: string;
    }) => {
      dispatch(userStopTyping({ conversationId, userId }));
    };
    onUserTyping(handleTyping);
    onUserStopTyping(handleStopTyping);
    return () => {
      offUserTyping(handleTyping);
      offUserStopTyping(handleStopTyping);
    };
  }, [isAuthenticated, dispatch]);
}

export default function App() {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((s) => s.auth);

  useEffect(() => {
    dispatch(initAuth());
  }, [dispatch]);

  useSocketEvents(isAuthenticated);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify-email" element={<VerifyEmailNoticePage />} />
      <Route path="/verify-email/:token" element={<VerifyEmailTokenPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/chat" element={<ChatPlaceholderPage />} />
          <Route path="/direct/:conversationId" element={<DirectChatPage />} />
          <Route path="/user/:userId/*" element={<UserProfilePage />} />
          <Route path="/profile" element={<EditProfilePage />} />
          <Route path="/explore/people" element={<ExplorePeoplePage />} />
        </Route>
      </Route>
    </Routes>
  );
}
