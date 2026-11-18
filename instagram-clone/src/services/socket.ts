import { io, type Socket } from "socket.io-client";
import { BASE_URL } from "@/lib/utils";
import type { Message } from "@/types";

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) return socket;
  socket = io(BASE_URL, {
    auth: { token },
  });
  socket.on("connect", () => {
    console.log("Socket connected:", socket?.id);
  });
  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });
  socket.on("connect_error", (err) => {
    console.error("Socket connect error:", err.message);
  });
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log("Socket cleared");
  }
};

export const onNewMessage = (cb: (msg: Message) => void) => {
  socket?.on("new_message", cb);
};

export const offNewMessage = (cb: (msg: Message) => void) => {
  socket?.off("new_message", cb);
};

export const emitTyping = (payload: {
  conversationId?: string;
  recipientId?: string;
}) => {
  socket?.emit("typing", payload);
};

export const emitStopTyping = (payload: {
  conversationId?: string;
  recipientId?: string;
}) => {
  socket?.emit("stop_typing", payload);
};

export const onUserTyping = (
  cb: (data: { conversationId: string; userId: string }) => void
) => {
  socket?.on("user_typing", cb);
};

export const offUserTyping = (
  cb: (data: { conversationId: string; userId: string }) => void
) => {
  socket?.off("user_typing", cb);
};

export const onUserStopTyping = (
  cb: (data: { conversationId: string; userId: string }) => void
) => {
  socket?.on("user_stop_typing", cb);
};

export const offUserStopTyping = (
  cb: (data: { conversationId: string; userId: string }) => void
) => {
  socket?.off("user_stop_typing", cb);
};
