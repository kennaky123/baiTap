import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bookmark,
  CirclePlus,
  Ellipsis,
  Heart,
  Image as ImageIcon,
  Maximize2,
  MessageCircle,
  Send,
  SquarePen,
  SquarePlay,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearPostDetail,
  fetchPostDetail,
} from "@/store/postDetailSlice";
import {
  clearComments,
  createPostComment,
  createReply,
  deleteComment,
  fetchPostComments,
  fetchReplies,
  increaseLimit,
  toggleHideReplies,
  toggleLikeComment,
  updateComment,
} from "@/store/commentSlice";
import {
  createPost,
  deletePost,
  resetDeletedPostId,
  toggleLikePost,
  toggleSavePost,
  updatePostCaption,
} from "@/store/postSlice";
import {
  clearSearch,
  fetchFollowers,
  fetchFollowing,
  fetchSearchHistory,
  followUser,
  searchUsers,
  unfollowUser,
} from "@/store/userSlice";
import {
  fetchConversations,
  fetchOrCreateConversation,
} from "@/store/messageSlice";
import {
  closeModal,
  openChatListModal,
  openCommentOptionsModal,
  openEditCommentModal,
  openEditPostModal,
  openMiniChat,
  openNewMessageModal,
  openPostOptionsModal,
} from "@/store/modalSlice";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Spinner,
  UserAvatar,
  UserSkeletonList,
} from "./ui";
import { ChatView } from "./ChatView";
import {
  formatRelativeTime,
  getImageUrl,
  getOtherParticipant,
  useDebounce,
  useEscapeKey,
  useIsChatRoute,
} from "@/lib/utils";
import type { CommentItem } from "@/types";

export function PostDetailModal({
  open,
  postId,
  onClose,
}: {
  open: boolean;
  postId: string | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { post, postDetailLoading } = useAppSelector((s) => s.postDetail);
  const deletedPostId = useAppSelector((s) => s.posts.deletedPostId);
  const { comments, hasMore, listLoading, createLoading } = useAppSelector(
    (s) => s.comments
  );
  const [content, setContent] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [replyingTo, setReplyingTo] = useState<CommentItem | null>(null);

  useEscapeKey(open, onClose);

  useEffect(() => {
    if (open) {
      const prevOverflow = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [open]);

  useEffect(() => {
    if (open && postId) {
      dispatch(fetchPostDetail(postId));
      dispatch(fetchPostComments({ postId }));
      dispatch(resetDeletedPostId());
    }
    return () => {
      dispatch(clearPostDetail());
      dispatch(clearComments());
    };
  }, [open, postId, dispatch]);

  useEffect(() => {
    if (open && deletedPostId === postId) {
      onClose();
    }
  }, [open, deletedPostId, postId, onClose]);

  if (!open) return null;

  if (!postDetailLoading && (!post || !post.userId)) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center overflow-hidden">
        <div className="bg-[#212328] p-6 rounded-lg text-white text-center">
          <p className="mb-4 text-sm text-gray-300">
            Bài viết này không còn tồn tại hoặc người dùng đã bị xoá.
          </p>
          <button onClick={onClose} className="text-blue-500 font-medium">
            Đóng
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex md:items-center md:justify-center"
    >
      <button
        className="absolute top-4 right-4 z-50 text-white text-xl md:top-4 md:right-5"
        onClick={onClose}
      >
        ✕
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-black overflow-hidden flex flex-col md:flex-row w-full lg:w-[90%] xl:w-[70%] md:rounded-lg h-dvh md:h-[90%]"
      >
        <div className="bg-black flex items-center justify-center h-[50vh] md:flex-1 md:h-auto md:max-h-full">
          {postDetailLoading && (
            <p className="text-white text-sm">Đang tải...</p>
          )}
          {!postDetailLoading && post?.mediaType === "image" && (
            <img
              src={getImageUrl(post.image)}
              alt="post"
              className="w-full h-full object-contain"
            />
          )}
          {!postDetailLoading && post?.mediaType === "video" && post.video && (
            <video
              src={getImageUrl(post.video)}
              controls
              autoPlay
              loop
              className="w-full h-full object-contain"
            />
          )}
        </div>

        <div className="w-full md:w-80 xl:w-120 bg-[#212328] text-white flex flex-col h-[50vh] md:h-full border-t md:border-t-0 md:border-l border-[#262626]">
          <div className="flex items-center gap-3 px-4 py-2 md:p-4 border-b border-[#262626]">
            <Link
              to={`/user/${post?.userId._id}`}
              onClick={onClose}
              className="flex items-center gap-3"
            >
              <UserAvatar
                src={post?.userId.profilePicture}
                name={post?.userId.username ?? ""}
                size={32}
              />
              <span className="font-medium">{post?.userId.username}</span>
            </Link>
            <p className="md:hidden text-gray-400 text-xs">
              {" "}
              •{" "}
              {post &&
                (() => {
                  const t = formatRelativeTime(post.createdAt);
                  return t === "Vừa xong" ? t : `${t} trước`;
                })()}
            </p>
            {post && (
              <button
                onClick={() =>
                  dispatch(
                    openPostOptionsModal({
                      postId: post._id,
                      ownerId: post.userId._id,
                      parentModal: "post",
                    })
                  )
                }
                className="ml-auto cursor-pointer"
              >
                <Ellipsis />
              </button>
            )}
          </div>

          <div className="flex-1 py-4 px-4 text-sm overflow-y-auto space-y-7 min-h-0">
            {post?.caption && (
              <div className="flex gap-3">
                <Link to={`/user/${post.userId._id}`} onClick={onClose}>
                  <UserAvatar
                    src={post.userId.profilePicture}
                    name={post.userId.username}
                    size={32}
                  />
                </Link>
                <div>
                  <p className="text-[#f8f9f9]">
                    <Link to={`/user/${post.userId._id}`} onClick={onClose}>
                      <span className="font-medium mr-1 text-white">
                        {post.userId.username}
                      </span>
                    </Link>
                    {post.caption}
                  </p>
                  <span className="mt-1 text-xs text-[#a2aab4]">
                    {formatRelativeTime(post.createdAt)}
                  </span>
                </div>
              </div>
            )}

            {listLoading && content.length === 0 && <Spinner />}

            {comments
              .filter((c) => c.userId)
              .map((comment) => (
                <div key={comment._id} className="flex gap-3">
                  <Link
                    to={`/user/${comment.userId._id}`}
                    className="cursor-pointer"
                    onClick={onClose}
                  >
                    <UserAvatar
                      src={comment.userId.profilePicture}
                      name={comment.userId.username}
                      size={32}
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="group">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-[#f8f9f9] wrap-break-word whitespace-pre-wrap">
                            <Link
                              to={`/user/${comment.userId._id}`}
                              onClick={onClose}
                            >
                              <span className="font-medium mr-1 text-white">
                                {comment.userId.username}
                              </span>
                            </Link>
                            {comment.content}
                          </p>
                        </div>
                        {post && (
                          <button
                            disabled={comment.likeLoading}
                            onClick={() =>
                              dispatch(
                                toggleLikeComment({
                                  postId: post._id,
                                  commentId: comment._id,
                                })
                              )
                            }
                            className="shrink-0 mt-1 text-xs cursor-pointer"
                          >
                            {comment.likeLoading ? (
                              <Spinner />
                            ) : (
                              <Heart
                                size={16}
                                className={`transition ${
                                  comment.isLiked
                                    ? "fill-red-500 text-red-500"
                                    : ""
                                }`}
                              />
                            )}
                          </button>
                        )}
                      </div>

                      <div
                        className={`flex items-center gap-3 mt-1 text-xs text-[#a2aab4] ${
                          comment.repliesHasMore ? "mb-5" : ""
                        }`}
                      >
                        <span>{formatRelativeTime(comment.createdAt)}</span>
                        {comment.likes !== 0 && (
                          <span className="font-semibold">
                            {comment.likes} lượt thích
                          </span>
                        )}
                        <button
                          className="cursor-pointer font-semibold"
                          onClick={() => {
                            setReplyingTo(comment);
                            inputRef.current?.focus();
                          }}
                        >
                          Trả lời
                        </button>
                        {post && (
                          <button
                            onClick={() =>
                              dispatch(
                                openCommentOptionsModal({
                                  postId: post._id,
                                  commentId: comment._id,
                                  ownerId: comment.userId._id,
                                })
                              )
                            }
                            className="ml-2 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <Ellipsis size={20} />
                          </button>
                        )}
                      </div>
                    </div>

                    {comment.replyCreating && (
                      <div className="ml-10 mt-2">
                        <Spinner />
                      </div>
                    )}

                    {comment.repliesVisible &&
                      comment.replies
                        .filter((r) => r.userId)
                        .map((reply) => (
                          <div key={reply._id} className="flex gap-3 my-5">
                            <Link
                              to={`/user/${reply.userId._id}`}
                              onClick={onClose}
                            >
                              <UserAvatar
                                src={reply.userId.profilePicture}
                                name={reply.userId.username}
                                size={28}
                              />
                            </Link>
                            <div className="flex-1 min-w-0">
                              <p className="text-[#f8f9f9] text-sm wrap-break-word whitespace-pre-wrap">
                                <Link
                                  to={`/user/${reply.userId._id}`}
                                  onClick={onClose}
                                >
                                  <span className="font-medium mr-1 text-white">
                                    {reply.userId.username}
                                  </span>
                                </Link>
                                {reply.content}
                              </p>
                              <div className="flex items-center">
                                <span className="text-xs text-[#a2aab4]">
                                  {formatRelativeTime(reply.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}

                    {comment.repliesHasMore && !comment.repliesLoading && post && (
                      <div
                        onClick={() =>
                          dispatch(
                            fetchReplies({
                              postId: post._id,
                              commentId: comment._id,
                            })
                          )
                        }
                        className="flex items-center gap-5 cursor-pointer"
                      >
                        <div className="w-6 h-px bg-white mt-1" />
                        <button className="text-xs text-[#a2a3b4] font-semibold cursor-pointer">
                          Xem câu trả lời
                        </button>
                      </div>
                    )}

                    {!comment.repliesHasMore &&
                      comment.repliesVisible &&
                      comment.replies.length > 0 && (
                        <div
                          className="mt-5 flex items-center gap-5 cursor-pointer"
                          onClick={() =>
                            dispatch(toggleHideReplies(comment._id))
                          }
                        >
                          <div className="w-6 h-px bg-white mt-1" />
                          <button className="text-xs text-[#a2a3b4] font-semibold cursor-pointer">
                            Ẩn câu trả lời
                          </button>
                        </div>
                      )}

                    {comment.repliesLoading && (
                      <div className="ml-10 mt-2">
                        <Spinner />
                      </div>
                    )}
                  </div>
                </div>
              ))}

            {hasMore && !listLoading && post && (
              <button
                onClick={() => {
                  dispatch(increaseLimit(10));
                  dispatch(fetchPostComments({ postId: post._id }));
                }}
                className="block mt-auto mx-auto cursor-pointer"
              >
                <CirclePlus />
              </button>
            )}
          </div>

          <div className="flex flex-col border-t border-[#262626]">
            <div className="px-3 py-2 border-b border-[#262626] md:border-none text-sm shrink-0">
              <div className="flex items-center md:gap-1 md:-ml-2 mb-2">
                {post && (
                  <button
                    className="p-2 cursor-pointer"
                    onClick={() => dispatch(toggleLikePost(post._id))}
                  >
                    <Heart
                      className={`h-6 w-6 hover:scale-105 transition ${
                        post.isLiked
                          ? "fill-red-500 text-red-500"
                          : "text-white"
                      }`}
                    />
                  </button>
                )}
                <button
                  onClick={() => inputRef.current?.focus()}
                  className="p-2 cursor-pointer"
                >
                  <MessageCircle className="h-6 w-6 hover:scale-105" />
                </button>
                <button className="p-2 cursor-pointer">
                  <Send className="h-6 w-6 hover:scale-105" />
                </button>
                {post && (
                  <button
                    className="p-2 ml-auto cursor-pointer"
                    onClick={() => dispatch(toggleSavePost(post._id))}
                  >
                    <Bookmark
                      className={`h-6 w-6 hover:scale-105 transition ${
                        post.isSaved ? "fill-white text-white" : "text-white"
                      }`}
                    />
                  </button>
                )}
              </div>
              <p className="font-medium">{post?.likes} lượt thích</p>
              <p className="hidden md:block text-gray-400 text-xs mt-1">
                {post &&
                  (() => {
                    const t = formatRelativeTime(post.createdAt);
                    return t === "Vừa xong" ? t : `${t} trước`;
                  })()}
              </p>
            </div>

            <div className="w-full p-3 border-t border-[#262626]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!content.trim() || !post) return;
                  if (replyingTo) {
                    dispatch(
                      createReply({
                        postId: post._id,
                        commentId: replyingTo._id,
                        content: content.trim(),
                      })
                    );
                    setReplyingTo(null);
                  } else {
                    dispatch(
                      createPostComment({
                        postId: post._id,
                        content: content.trim(),
                        parentCommentId: null,
                      })
                    );
                  }
                  setContent("");
                }}
                className="flex items-center gap-3 min-w-0"
              >
                {replyingTo && (
                  <div className="text-xs text-blue-400 flex items-center gap-2">
                    @{replyingTo.userId.username}
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      className="text-gray-400"
                    >
                      ✕
                    </button>
                  </div>
                )}
                <input
                  ref={inputRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Bình luận..."
                  className="flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder-gray-400 text-wrap"
                />
                <button
                  type="submit"
                  disabled={!content.trim() || createLoading}
                  className="text-sm font-medium text-blue-500 hover:text-blue-400 disabled:text-blue-500/40 cursor-default"
                >
                  {createLoading ? <Spinner /> : "Đăng"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewMessageModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { searchResult, searchLoading, searchHistory } = useAppSelector(
    (s) => s.users
  );
  const myId = useAppSelector((s) => s.auth.user?._id);
  const filteredResults = searchResult.filter((u) => u._id !== myId);
  const [query, setQuery] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 400);

  useEffect(() => {
    if (open) {
      setQuery("");
      dispatch(clearSearch());
      dispatch(fetchSearchHistory());
    }
  }, [open, dispatch]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      dispatch(clearSearch());
      return;
    }
    dispatch(searchUsers(debouncedQuery));
  }, [debouncedQuery, dispatch]);

  const handleOpenChat = async (targetUserId: string) => {
    if (openingId) return;
    try {
      setOpeningId(targetUserId);
      const conv = await dispatch(
        fetchOrCreateConversation(targetUserId)
      ).unwrap();
      onClose();
      navigate(`/direct/${conv._id}`);
    } catch (e) {
      console.error("Không thể mở cuộc trò chuyện:", e);
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-137 min-h-105 p-0 gap-0 dark:bg-[#212328] border-none flex flex-col">
        <DialogHeader className="px-4 pt-4 pb-3 border-b border-[#363636]">
          <DialogTitle className="text-center">Tin nhắn mới</DialogTitle>
          <DialogClose />
        </DialogHeader>
        <div className="flex items-center gap-4 px-4 py-3 border-b border-[#363636]">
          <label className="font-semibold">Tới:</label>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm..."
            className="w-full bg-transparent outline-none text-sm"
            autoFocus
          />
        </div>
        <div className="max-h-105 overflow-y-auto">
          {searchLoading && (
            <div className="px-4 py-2">
              <UserSkeletonList count={6} />
            </div>
          )}
          {!searchLoading &&
            filteredResults.map((user) => (
              <div
                key={user._id}
                onClick={() => handleOpenChat(user._id)}
                className={`flex items-center gap-3 px-4 py-2 hover:bg-gray-800 cursor-pointer ${
                  openingId === user._id ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <UserAvatar
                  src={user.profilePicture}
                  name={user.username}
                  size={44}
                />
                <div>
                  <p className="text-sm font-medium">{user.username}</p>
                  <p className="text-xs text-[#67a17a] dark:text-[#a8a8a8]">
                    {user.fullName}
                  </p>
                </div>
              </div>
            ))}
          {!searchLoading && debouncedQuery && searchResult.length === 0 && (
            <p className="px-4 py-3 text-sm text-gray-400">
              Không tìm thấy kết quả
            </p>
          )}
        </div>
        {!query && searchHistory.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="ml-4 text-sm font-semibold my-3">Gợi ý</p>
            </div>
            {searchHistory.map((item) => (
              <div
                key={item._id}
                onClick={() => handleOpenChat(item.searchedUserId._id)}
                className="flex items-center justify-between px-4 py-2 dark:hover:bg-[#333] cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={item.searchedUserId.profilePicture}
                    name={item.searchedUserId.username}
                    size={44}
                  />
                  <div>
                    <p className="text-sm font-semibold">
                      {item.searchedUserId.username}
                    </p>
                    <p className="text-sm text-gray-400">
                      {item.searchedUserId.fullName}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function CreatePostModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const dispatch = useAppDispatch();
  const { createLoading } = useAppSelector((s) => s.posts);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.size > 50 * 1024 * 1024) {
        alert("File upload tối đa 50MB");
        return;
      }
      setFile(selected);
    }
  };

  const resetForm = () => {
    setFile(null);
    setCaption("");
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  useEffect(() => {
    if (open) resetForm();
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val && !createLoading) {
          resetForm();
          onClose();
        }
      }}
    >
      <DialogContent className="w-[80%] h-[80%] p-0 dark:bg-[#212328] border-none flex flex-col gap-0">
        <DialogHeader className="h-14 flex gap-0 items-center justify-center border-b border-[#363636]">
          <DialogTitle className="font-semibold">Tạo bài viết mới</DialogTitle>
          <DialogDescription />
        </DialogHeader>
        {file ? (
          <div className="flex flex-col h-full">
            <div className="flex-1 flex items-center justify-center bg-black/40">
              <div className="relative w-full h-full flex items-center justify-center">
                {preview &&
                  (file.type.startsWith("image") ? (
                    <img
                      src={preview}
                      alt="preview"
                      className="max-h-[90%] max-w-full object-contain"
                    />
                  ) : (
                    <video
                      src={preview}
                      autoPlay
                      className="max-h-full max-w-full"
                    />
                  ))}
              </div>
            </div>
            <div className="flex items-center border-t border-[#363636] shrink-0">
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Viết chú thích..."
                className="px-3 py-4 bg-transparent outline-none resize-none w-full text-sm max-h-32"
              />
              <button
                onClick={resetForm}
                className="px-4 py-3 text-sm font-semibold text-gray-400 hover:text-red-500 cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={async () => {
                  if (file) {
                    await dispatch(createPost({ file, caption })).unwrap();
                    onClose();
                  }
                }}
                disabled={!file || createLoading}
                className="px-4 py-3 font-semibold text-[#85a1ff] disabled:opacity-40 hover:text-[#85a1ff]/80 cursor-pointer flex items-center gap-2"
              >
                {createLoading ? <Spinner /> : "Đăng"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="flex gap-2">
              <ImageIcon size={48} />
              <SquarePlay size={48} />
            </div>
            <p className="text-lg">Tải ảnh và video vào đây</p>
            <button
              onClick={() => fileRef.current?.click()}
              className="mt-2 px-4 py-2 bg-[#4a5df9] rounded-lg text-sm font-semibold hover:bg-[#4a5df9]/80 cursor-pointer"
            >
              Chọn từ máy tính
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              hidden
              onChange={handleSelectFile}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FollowersFollowingModal({
  open,
  userId,
  type,
  onClose,
}: {
  open: boolean;
  userId: string | null;
  type: "followers" | "following";
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { followers, following, userLoading, followLoadingIds } =
    useAppSelector((s) => s.users);
  const authUserId = useAppSelector((s) => s.auth.user?._id);

  const list = (type === "followers" ? followers : following).filter(
    (u) => u && u._id && u.username
  );
  const title = type === "followers" ? "Người theo dõi" : "Đang theo dõi";

  useEffect(() => {
    if (!open || !userId) return;
    if (type === "followers") {
      dispatch(fetchFollowers(userId));
      if (authUserId) dispatch(fetchFollowing(authUserId));
    } else {
      dispatch(fetchFollowing(userId));
    }
  }, [open, userId, type, authUserId, dispatch]);

  const followingIds = new Set(following.map((u) => u._id));
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 dark:bg-black/70 flex justify-center items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-gray-600 dark:bg-[#262626] w-140 rounded-xl overflow-hidden"
      >
        <div className="text-center py-3 border-b font-semibold">{title}</div>
        <div className="max-h-100 overflow-y-auto p-4 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full dark:[&::-webkit-scrollbar-track]:bg-[#2c2c2c] dark:[&::-webkit-scrollbar-thumb]:bg-[#9f9f9f]">
          {userLoading ? (
            <UserSkeletonList count={5} />
          ) : list.length === 0 ? (
            <p className="text-sm text-[#6a717a] dark:text-gray-400 text-center py-6">
              Danh sách trống
            </p>
          ) : (
            <div className="space-y-4">
              {list.map((u) => {
                const isSelf = u._id === authUserId;
                const loading = followLoadingIds.includes(u._id);
                const isFollowing =
                  type === "following" ? true : followingIds.has(u._id);

                return (
                  <div
                    key={u._id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <Link to={`/user/${u._id}`} onClick={onClose}>
                        <UserAvatar
                          src={u.profilePicture}
                          name={u.username}
                          size={36}
                        />
                      </Link>
                      <div>
                        <Link to={`/user/${u._id}`} onClick={onClose}>
                          <p className="text-sm font-medium">{u.username}</p>
                        </Link>
                        <p className="text-xs text-gray-400">{u.fullName}</p>
                      </div>
                    </div>
                    {!isSelf && (
                      <button
                        disabled={loading}
                        onClick={() =>
                          dispatch(
                            isFollowing
                              ? unfollowUser({
                                  targetUserId: u._id,
                                  authUserId,
                                })
                              : followUser({
                                  targetUserId: u._id,
                                  authUserId,
                                })
                          )
                        }
                        className={`py-1.5 px-5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                          isFollowing
                            ? "bg-white hover:bg-white/70 dark:bg-[#25292e] dark:hover:bg-[#333]/80"
                            : "bg-[#4a5df9] hover:bg-[#4a5df9]/80"
                        }`}
                      >
                        {loading ? (
                          <Spinner />
                        ) : isFollowing ? (
                          "Đang theo dõi"
                        ) : (
                          "Theo dõi"
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CommentOptionsModal() {
  const dispatch = useAppDispatch();
  const [confirming, setConfirming] = useState(false);
  const deletingRef = useRef(false);
  const { activeModal, commentOwnerId, commentId, postId } = useAppSelector(
    (s) => s.modals
  );
  const { deleteLoading } = useAppSelector((s) => s.comments);
  const isOwner = useAppSelector((s) => s.auth.user?._id) === commentOwnerId;

  useEffect(() => {
    if (deletingRef.current && !deleteLoading) {
      dispatch(closeModal());
      setConfirming(false);
      deletingRef.current = false;
    }
  }, [deleteLoading, dispatch]);

  if (activeModal !== "comment-options" || !commentId || !postId) return null;

  return (
    <div
      onClick={() => dispatch(closeModal())}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#212328] rounded-xl w-90 text-sm text-[#f8f9f9] overflow-hidden"
      >
        {isOwner && !confirming && (
          <>
            <button
              onClick={() =>
                dispatch(openEditCommentModal({ postId, commentId }))
              }
              className="w-full py-3 hover:bg-[#333] cursor-pointer"
            >
              Chỉnh sửa
            </button>
            <button
              onClick={() => setConfirming(true)}
              className="w-full py-3 text-red-500 hover:bg-[#333] font-semibold cursor-pointer"
            >
              Xóa bình luận
            </button>
            <button
              onClick={() => dispatch(closeModal())}
              className="w-full py-3 border-t border-[#333] hover:bg-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
        {isOwner && confirming && (
          <>
            <p className="text-center py-4 text-red-400">
              Bạn chắc chắn muốn xóa bình luận này?
            </p>
            <button
              disabled={deleteLoading}
              onClick={() => {
                deletingRef.current = true;
                dispatch(deleteComment({ postId, commentId }));
              }}
              className="w-full py-3 text-red-500 font-semibold hover:bg-[#333] disabled:opacity-50 cursor-pointer"
            >
              {deleteLoading ? "Đang xóa..." : "Xác nhận xóa"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={deleteLoading}
              className="w-full py-3 border-t border-[#333] hover:bg-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
        {!isOwner && (
          <>
            <button className="w-full py-3 text-red-500 font-semibold hover:bg-[#333] cursor-pointer">
              Báo cáo
            </button>
            <button
              onClick={() => dispatch(closeModal())}
              className="w-full py-3 border-t border-[#333] hover:bg-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function PostOptionsModal() {
  const dispatch = useAppDispatch();
  const [confirming, setConfirming] = useState(false);
  const { activeModal, ownerId, postId } = useAppSelector((s) => s.modals);
  const { deleteLoading } = useAppSelector((s) => s.posts);
  const isOwner = useAppSelector((s) => s.auth.user?._id) === ownerId;

  useEffect(() => {
    if (activeModal !== "post-options") setConfirming(false);
  }, [activeModal, postId]);

  if (activeModal !== "post-options" || !postId) return null;

  return (
    <div
      onClick={() => dispatch(closeModal())}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#212328] rounded-xl w-90 text-sm text-[#f8f9f9] overflow-hidden"
      >
        {isOwner && !confirming && (
          <>
            <button
              onClick={() => dispatch(openEditPostModal({ postId }))}
              className="w-full py-3 hover:bg-[#333] cursor-pointer"
            >
              Đổi tiêu đề
            </button>
            <button
              onClick={() => setConfirming(true)}
              className="w-full py-3 text-red-500 hover:bg-[#333] font-semibold cursor-pointer"
            >
              Xóa bài viết
            </button>
            <button
              onClick={() => dispatch(closeModal())}
              className="w-full py-3 border-t border-[#333] hover:bg-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
        {isOwner && confirming && (
          <>
            <p className="text-center py-4 text-red-400">
              Bạn chắc chắn muốn xóa bài viết này?
            </p>
            <button
              disabled={deleteLoading}
              onClick={() => {
                dispatch(deletePost(postId));
                dispatch(closeModal());
              }}
              className="w-full py-3 text-red-500 font-semibold hover:bg-[#333] disabled:opacity-50 cursor-pointer"
            >
              {deleteLoading ? "Đang xóa..." : "Xác nhận xóa"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={deleteLoading}
              className="w-full py-3 hover:bg-[#333] border-t border-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
        {!isOwner && (
          <>
            <button className="w-full py-3 text-red-500 font-semibold hover:bg-[#333] cursor-pointer">
              Báo cáo
            </button>
            <button
              onClick={() => dispatch(closeModal())}
              className="w-full py-3 border-t border-[#333] hover:bg-[#333] cursor-pointer"
            >
              Hủy
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function EditCommentModal() {
  const dispatch = useAppDispatch();
  const { activeModal, postId, commentId } = useAppSelector((s) => s.modals);
  const comment = useAppSelector((s) =>
    s.comments.comments.find((c) => c._id === commentId)
  );
  const updateLoading = comment?.updateLoading;
  const [content, setContent] = useState("");

  useEffect(() => {
    if (!updateLoading && activeModal === "edit-comment" && comment) {
      setContent(comment.content);
    }
  }, [activeModal, comment, updateLoading]);

  const handleSave = async () => {
    if (!postId || !commentId) return;
    try {
      await dispatch(
        updateComment({ postId, commentId, content: content.trim() })
      ).unwrap();
      dispatch(closeModal());
    } catch {
      // ignore
    }
  };

  if (activeModal !== "edit-comment" || !comment) return null;
  const isChanged = content.trim() !== comment.content;

  return (
    <div
      onClick={() => dispatch(closeModal())}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#262626] rounded-xl w-120 h-100 p-4 text-white flex flex-col"
      >
        <h3 className="font-semibold mb-3">Chỉnh sửa bình luận</h3>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 bg-[#1c1c1c] p-2 rounded outline-none text-sm resize-none"
          rows={4}
        />
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={() => dispatch(closeModal())}
            className="text-sm text-gray-400 cursor-pointer hover:text-white"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={!isChanged || updateLoading}
            className="text-sm font-medium text-blue-500 cursor-pointer disabled:text-gray-400 disabled:pointer-events-none"
          >
            {updateLoading ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditPostModal() {
  const dispatch = useAppDispatch();
  const { activeModal, postId } = useAppSelector((s) => s.modals);
  const post = useAppSelector(
    (s) =>
      s.posts.posts.find((p) => p._id === postId) ??
      (s.postDetail.post?._id === postId ? s.postDetail.post : undefined)
  );
  const updateLoading = useAppSelector((s) => s.posts.updateLoading);
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (activeModal === "edit-post" && post) {
      setCaption(post.caption ?? "");
    }
  }, [activeModal, post]);

  const handleSave = async () => {
    if (!postId) return;
    try {
      await dispatch(
        updatePostCaption({ postId, caption: caption.trim() })
      ).unwrap();
      dispatch(closeModal());
    } catch {
      // ignore
    }
  };

  if (activeModal !== "edit-post" || !post) return null;
  const isChanged = caption.trim() !== (post.caption ?? "");

  return (
    <div
      onClick={() => dispatch(closeModal())}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#262626] rounded-xl w-120 h-60 p-4 text-white flex flex-col"
      >
        <h3 className="font-semibold mb-3">Chỉnh sửa tiêu đề</h3>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={4}
          className="flex-1 bg-[#1c1c1c] p-2 rounded outline-none text-sm resize-none"
        />
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={() => dispatch(closeModal())}
            className="text-sm text-gray-400 cursor-pointer hover:text-white"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={!isChanged || updateLoading}
            className="text-sm font-medium text-blue-500 cursor-pointer disabled:text-gray-400 disabled:pointer-events-none"
          >
            {updateLoading ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GlobalModals() {
  const dispatch = useAppDispatch();
  const { activeModal, postId, userId, parentModal } = useAppSelector(
    (s) => s.modals
  );
  const isPostModalOpen = activeModal === "post" || parentModal === "post";

  return (
    <>
      <PostDetailModal
        open={isPostModalOpen}
        postId={isPostModalOpen ? postId : null}
        onClose={() => dispatch(closeModal())}
      />
      <NewMessageModal
        open={activeModal === "new-message"}
        onClose={() => dispatch(closeModal())}
      />
      <CreatePostModal
        open={activeModal === "create"}
        onClose={() => dispatch(closeModal())}
      />
      <FollowersFollowingModal
        open={activeModal === "followers"}
        userId={userId}
        type="followers"
        onClose={() => dispatch(closeModal())}
      />
      <FollowersFollowingModal
        open={activeModal === "following"}
        userId={userId}
        type="following"
        onClose={() => dispatch(closeModal())}
      />
      <CommentOptionsModal />
      <PostOptionsModal />
      <EditCommentModal />
      <EditPostModal />
    </>
  );
}

export function FloatingChatButton() {
  const dispatch = useAppDispatch();
  const { conversations } = useAppSelector((s) => s.messages);
  const user = useAppSelector((s) => s.auth.user);
  const isChat = useIsChatRoute();

  const recentParticipants = conversations
    .map((c) => getOtherParticipant(c, user?._id))
    .filter(Boolean)
    .slice(0, 3);

  if (isChat) return null;

  return (
    <button
      onClick={() => dispatch(openChatListModal())}
      className="hidden fixed right-4 bottom-4 sm:right-6 sm:bottom-6 lg:right-10 lg:bottom-10 sm:flex items-center gap-3 w-14 lg:w-auto h-14 px-0 lg:px-5 rounded-full dark:bg-[#212328] dark:hover:bg-[#212328]/50 shadow-2xl cursor-pointer"
    >
      <Send size={24} className="mx-4 lg:mx-0" />
      <span className="hidden lg:inline font-semibold whitespace-nowrap">
        Tin nhắn
      </span>
      <div className="hidden lg:flex -space-x-1 ml-4">
        {recentParticipants.map((p, idx) => (
          <UserAvatar
            key={idx}
            src={p?.profilePicture}
            name={p?.username}
            size={24}
          />
        ))}
      </div>
    </button>
  );
}

export function FloatingChatListModal() {
  const dispatch = useAppDispatch();
  const { activeModal } = useAppSelector((s) => s.modals);
  const isOpen = activeModal === "chat-list";
  const { conversations, conversationsLoading } = useAppSelector(
    (s) => s.messages
  );
  const user = useAppSelector((s) => s.auth.user);
  const isChat = useIsChatRoute();

  useEffect(() => {
    if (isOpen) dispatch(fetchConversations());
  }, [isOpen, dispatch]);

  if (!isOpen || !user || isChat) return null;
  const validConversations = conversations.filter(
    (c) => !!getOtherParticipant(c, user._id)
  );

  return (
    <div className="fixed bottom-14 right-2 sm:bottom-10 sm:right-10 w-90 max-h-130 bg-white dark:bg-[#212328] rounded-xl shadow-2xl z-50 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-[#363636]">
        <span className="font-semibold text-lg">Tin nhắn</span>
        <div className="flex gap-3">
          <button
            onClick={() => dispatch(openNewMessageModal())}
            className="cursor-pointer hover:opacity-70"
          >
            <SquarePen size={20} />
          </button>
          <button
            onClick={() => dispatch(closeModal())}
            className="cursor-pointer hover:opacity-70"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full dark:[&::-webkit-scrollbar-track]:bg-[#2c2c2c] dark:[&::-webkit-scrollbar-thumb]:bg-[#9f9f9f]">
        {conversationsLoading ? (
          <div className="w-4 mx-auto py-6">
            <Spinner />
          </div>
        ) : validConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center text-gray-400">
            <ImageIcon size={48} className="mb-4 opacity-60" />
            <p className="text-sm font-medium">Chưa có tin nhắn nào</p>
            <p className="text-xs mt-1">Hãy bắt đầu trò chuyện với ai đó</p>
            <button
              onClick={() => dispatch(openNewMessageModal())}
              className="mt-4 px-4 py-2 rounded-full bg-blue-500 text-white text-sm font-semibold hover:bg-blue-600"
            >
              Tin nhắn mới
            </button>
          </div>
        ) : (
          validConversations.map((conv) => {
            const other = getOtherParticipant(conv, user._id);
            return (
              <div
                key={conv._id}
                onClick={() => dispatch(openMiniChat(conv._id))}
                className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-[#333]"
              >
                <UserAvatar
                  src={other?.profilePicture}
                  name={other?.username}
                  size={44}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate text-sm">
                    {other?.username}
                  </p>
                  <div className="flex gap-1 text-xs text-[#a8a8a8] truncate">
                    {conv.lastMessage?.messageType === "image" ? (
                      <span className="flex items-center gap-1">
                        <ImageIcon size={14} />
                        Ảnh
                      </span>
                    ) : (
                      conv.lastMessage?.content || "Bắt đầu trò chuyện"
                    )}
                    {conv.lastMessageAt && (
                      <span>· {formatRelativeTime(conv.lastMessageAt)}</span>
                    )}
                  </div>
                </div>
                {conv.unreadCount > 0 && (
                  <span className="min-w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function MiniChatModal() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { activeModal, conversationId } = useAppSelector((s) => s.modals);
  const isChat = useIsChatRoute();

  if (activeModal !== "chat-mini" || !conversationId || isChat) return null;

  return (
    <div className="fixed bottom-14 right-2 sm:bottom-10 sm:right-10 w-90 h-130 max-h-160 bg-white dark:bg-[#212328] rounded-xl shadow-2xl flex flex-col z-99 overflow-hidden">
      <button
        onClick={() => navigate(`/direct/${conversationId}`)}
        className="absolute top-9 right-13 hover:opacity-70 cursor-pointer"
      >
        <Maximize2 size={20} />
      </button>
      <button
        onClick={() => dispatch(closeModal())}
        className="absolute top-9 right-3 hover:opacity-70 cursor-pointer"
      >
        <X />
      </button>
      <ChatView variant="modal" />
    </div>
  );
}
