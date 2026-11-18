import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Info, Phone, Video } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearMessages,
  fetchMessages,
  markMessageAsRead,
  pushOptimisticMessage,
  sendImageMessage,
  sendTextMessage,
  setCurrentConversation,
  updateMessageStatus,
} from "@/store/messageSlice";
import { backToChatList } from "@/store/modalSlice";
import { emitStopTyping, emitTyping } from "@/services/socket";
import { Spinner, UserAvatar } from "./ui";
import {
  formatMessageTime,
  getImageUrl,
  getOtherParticipant,
} from "@/lib/utils";

export function ChatView({
  variant = "page",
}: {
  variant?: "page" | "modal";
}) {
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const dispatch = useAppDispatch();
  const { conversationId: routeConvId } = useParams<{
    conversationId: string;
  }>();
  const modalConvId = useAppSelector((s) => s.modals.conversationId);
  const activeConvId = variant === "modal" ? modalConvId : routeConvId;

  const {
    currentConversation,
    conversations,
    messages,
    messagesLoading,
  } = useAppSelector((s) => s.messages);
  const typingUsers = useAppSelector(
    (s) => s.messages.typingUsers[currentConversation?._id || ""]
  );
  const user = useAppSelector((s) => s.auth.user);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recipient = useMemo(() => {
    if (!currentConversation || !user) return null;
    return getOtherParticipant(currentConversation, user._id) ?? null;
  }, [currentConversation, user]);

  const handleSend = async () => {
    if (!activeConvId || !recipient || sending) return;
    try {
      setSending(true);
      if (imageFile) {
        const tempId = `optimistic_${crypto.randomUUID()}`;
        dispatch(
          pushOptimisticMessage({
            _id: tempId,
            conversationId: activeConvId,
            senderId: user!,
            recipientId: recipient._id,
            messageType: "image",
            content: "",
            imageUrl: previewUrl ?? "",
            isRead: true,
            createdAt: new Date().toISOString(),
            optimistic: true,
            status: "sending",
          })
        );
        setImageFile(null);
        setPreviewUrl(null);
        try {
          await dispatch(
            sendImageMessage({
              conversationId: activeConvId,
              recipientId: recipient._id,
              image: imageFile,
            })
          ).unwrap();
        } catch {
          dispatch(updateMessageStatus({ id: tempId, status: "failed" }));
        }
        return;
      }
      if (!text.trim()) return;
      await dispatch(
        sendTextMessage({
          conversationId: activeConvId,
          recipientId: recipient._id,
          content: text,
        })
      ).unwrap();
      setText("");
    } catch (e) {
      console.error("Gửi tin nhắn thất bại:", e);
    } finally {
      setSending(false);
    }
  };

  const handleSelectImage = (file?: File) => {
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleTyping = () => {
    if (!currentConversation || !recipient?._id) return;
    emitTyping({
      conversationId: currentConversation._id,
      recipientId: recipient._id,
    });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitStopTyping({
        conversationId: currentConversation._id,
        recipientId: recipient._id,
      });
    }, 1200);
  };

  useEffect(() => {
    if (!activeConvId || conversations.length === 0) return;
    const found = conversations.find((c) => c._id === activeConvId);
    if (found) dispatch(setCurrentConversation(found));
  }, [activeConvId, conversations, dispatch]);

  useEffect(() => {
    if (activeConvId) dispatch(fetchMessages(activeConvId));
  }, [activeConvId, dispatch]);

  useEffect(() => {
    return () => {
      dispatch(clearMessages());
    };
  }, [dispatch]);

  useEffect(() => {
    return () => {
      if (currentConversation && recipient?._id) {
        emitStopTyping({
          conversationId: currentConversation._id,
          recipientId: recipient._id,
        });
      }
    };
  }, [currentConversation, recipient]);

  useEffect(() => {
    if (!messages.length || !user) return;
    messages.forEach((msg) => {
      if (msg.optimistic) return;
      const senderId =
        typeof msg.senderId === "string" ? msg.senderId : msg.senderId._id;
      if (!msg.isRead && senderId !== user._id) {
        dispatch(markMessageAsRead(msg._id));
      }
    });
  }, [messages, user, dispatch]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!currentConversation || !recipient) {
    return (
      <div className="flex items-center justify-center h-full">
        Đang tải cuộc trò chuyện...
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col w-full h-full text-white ${
        variant === "page" ? "md:ml-54 lg:ml-36 xl:ml-44" : ""
      }`}
    >
      <div
        className={`flex items-center px-4 border-b border-[#363636] ${
          variant === "page" ? "-mt-7 pb-3" : "pb-3 pt-7 shrink-0"
        }`}
      >
        {variant === "modal" && (
          <button
            onClick={() => dispatch(backToChatList())}
            className="-ml-2 mr-2 cursor-pointer hover:opacity-70"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        <Link to={`/user/${recipient._id}`}>
          <UserAvatar
            src={recipient.profilePicture}
            name={recipient.username}
            size={variant === "page" ? 44 : 32}
          />
        </Link>
        <div className="ml-3">
          <p className="font-semibold dark:text-[#f5f5f5] text-[#0c1014]">
            {recipient.fullName}
          </p>
          {variant === "page" && (
            <p className="text-xs dark:text-[#a8a8a8] text-[#6a717a]">
              {recipient.username}
            </p>
          )}
        </div>
        {variant === "page" && (
          <div className="flex items-center ml-auto gap-5 text-foreground">
            <Phone />
            <Video />
            <Info />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full dark:[&::-webkit-scrollbar-track]:bg-[#2c2c2c] dark:[&::-webkit-scrollbar-thumb]:bg-[#9f9f9f]">
        <div className="flex flex-col justify-end min-h-full space-y-2">
          {messagesLoading && (
            <div className="mx-auto">
              <Spinner />
            </div>
          )}
          {!messagesLoading &&
            messages.map((msg, idx) => {
              const senderId =
                typeof msg.senderId === "string"
                  ? msg.senderId
                  : msg.senderId._id;
              const isMe = senderId === user?._id;
              const prevMsg = messages[idx - 1];
              const showTime =
                !prevMsg ||
                new Date(msg.createdAt).getTime() -
                  new Date(prevMsg.createdAt).getTime() >
                  300 * 1000;

              return (
                <div key={msg._id}>
                  {showTime && (
                    <div className="text-center text-xs text-[#8a8d91] my-3">
                      {formatMessageTime(msg.createdAt)}
                    </div>
                  )}
                  <div
                    className={`flex items-center gap-3 ${
                      isMe ? "justify-end" : "justify-start"
                    }`}
                  >
                    {typeof msg.senderId !== "string" && !isMe && (
                      <UserAvatar
                        src={getImageUrl(msg.senderId.profilePicture)}
                        name={msg.senderId.username}
                        size={28}
                      />
                    )}
                    <div
                      className={`text-[15px] rounded-2xl ${
                        msg.messageType === "text" ? "px-3 py-2" : ""
                      } ${
                        isMe
                          ? "bg-[#4a5df9]"
                          : "text-[#0c1014] dark:text-[#f5f5f5] dark:bg-[#25292e]"
                      }`}
                    >
                      {msg.messageType === "text" && msg.content}
                      {msg.messageType === "image" && (
                        <div className="relative">
                          <img
                            src={getImageUrl(msg.imageUrl)}
                            alt="message"
                            className={`rounded-2xl ${
                              variant === "page" ? "max-w-65" : "max-w-42"
                            } ${msg.status === "sending" ? "opacity-60" : ""}`}
                          />
                          {msg.status === "sending" && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Spinner />
                            </div>
                          )}
                          {msg.status === "failed" && (
                            <p className="text-xs text-red-400 mt-1">
                              Gửi thất bại
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          <div
            className={`flex items-center gap-4 m-0 ${
              variant === "page" ? "h-10" : "h-5"
            }`}
          >
            {typingUsers && typingUsers.length > 0 && (
              <>
                <UserAvatar
                  src={getImageUrl(recipient.profilePicture)}
                  name={recipient.username}
                  size={28}
                />
                <div className="flex gap-1 text-lg">
                  <span className="animate-bounce">.</span>
                  <span className="animate-bounce delay-150">.</span>
                  <span className="animate-bounce delay-300">.</span>
                </div>
              </>
            )}
          </div>
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="px-4 pb-3 -mb-4">
        <div className="flex items-end gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectImage(e.target.files?.[0])}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mb-1 cursor-pointer"
          >
            <img src="/icons/picture.svg" alt="" className="w-7 h-7" />
          </button>
          <div className="flex-1 border border-[#363636] rounded-2xl px-3 py-2 bg-transparent">
            {previewUrl && (
              <div
                className={`relative my-2 ${
                  variant === "page" ? "w-32" : "w-18"
                }`}
              >
                <img
                  src={previewUrl}
                  alt="preview"
                  className="rounded-xl w-full object-cover"
                />
                <button
                  onClick={() => {
                    setImageFile(null);
                    setPreviewUrl(null);
                  }}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 text-white text-xs rounded-full flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="flex items-center">
              <input
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  handleTyping();
                }}
                placeholder="Nhập tin nhắn..."
                className="flex-1 bg-transparent text-sm outline-none px-1 text-[#0c1014] dark:text-[#f5f5f5]"
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
              />
              <button
                disabled={sending || (!text.trim() && !imageFile)}
                onClick={handleSend}
                className="ml-3 text-blue-500 font-semibold disabled:opacity-40"
              >
                Gửi
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
