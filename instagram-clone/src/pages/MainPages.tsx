import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bookmark,
  Clapperboard,
  Ellipsis,
  Grid3x3,
  Heart,
  Images,
  ListVideo,
  MessageCircle,
  MessageCircleMore,
  Send,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchExplorePosts,
  fetchNewsfeed,
  resetExplore,
  resetNewsFeed,
  toggleLikePost,
  toggleSavePost,
} from "@/store/postSlice";
import {
  fetchProfileById,
  fetchSuggested,
  followUser,
  unfollowUser,
} from "@/store/userSlice";
import {
  fetchOrCreateConversation,
  setCurrentConversation,
} from "@/store/messageSlice";
import {
  closeChatModals,
  openFollowersModal,
  openFollowingModal,
  openMiniChat,
  openNewMessageModal,
  openPostModal,
  openPostOptionsModal,
} from "@/store/modalSlice";
import { resetProfileUpdated, updateProfile } from "@/store/authSlice";
import { fetchUserPostsApi } from "@/services/api";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  FullScreenLoader,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
  UserAvatar,
} from "@/components/ui";
import { MobileBottomNav, MobileHeader, Sidebar } from "@/components/Sidebar";
import {
  FloatingChatButton,
  FloatingChatListModal,
  GlobalModals,
  MiniChatModal,
} from "@/components/Modals";
import { ChatView } from "@/components/ChatView";
import { formatRelativeTime, getImageUrl } from "@/lib/utils";
import type { Post } from "@/types";

export function MainLayout() {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/chat" || pathname.startsWith("/direct")) {
      dispatch(closeChatModals());
    }
  }, [pathname, dispatch]);

  return (
    <div className="flex min-h-screen">
      <MobileHeader />
      <MobileBottomNav />
      <Sidebar />
      <main className="mt-16 sm:mt-8 sm:ml-20 lg:ml-60 xl:ml-72 pt-4 sm:pt-6 pb-20 sm:pb-16 px-4 sm:px-5 flex-1 flex justify-center">
        <Outlet />
        <GlobalModals />
      </main>
      <FloatingChatButton />
      <FloatingChatListModal />
      <MiniChatModal />
    </div>
  );
}

function SuggestedSidebar() {
  const dispatch = useAppDispatch();
  const { suggestedUsers, userLoading, followLoadingIds } = useAppSelector(
    (s) => s.users
  );
  const user = useAppSelector((s) => s.auth.user);

  if (userLoading) return <FullScreenLoader />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mt-6">
        <span className="text-sm font-semibold">Gợi ý cho bạn</span>
        <NavLink to="/explore/people">
          <button className="text-sm font-semibold cursor-pointer">
            Xem tất cả
          </button>
        </NavLink>
      </div>

      {suggestedUsers.map((u) => {
        const loading = followLoadingIds.includes(u._id);
        return (
          <div key={u._id} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to={`/user/${u._id}`}>
                <UserAvatar
                  src={u.profilePicture}
                  name={u.fullName}
                  size={44}
                />
              </Link>
              <div>
                <Link
                  to={`/user/${u._id}`}
                  className="text-xs xl:text-sm font-semibold"
                >
                  {u.username}
                </Link>
                <p className="text-xs text-muted-foreground">Gợi ý cho bạn</p>
              </div>
            </div>
            <button
              disabled={loading}
              onClick={() =>
                u.isFollowing
                  ? dispatch(
                      unfollowUser({
                        targetUserId: u._id,
                        authUserId: user?._id,
                      })
                    )
                  : dispatch(
                      followUser({
                        targetUserId: u._id,
                        authUserId: user?._id,
                      })
                    )
              }
              className={`text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                u.isFollowing
                  ? "text-muted-foreground cursor-default"
                  : "text-blue-500 hover:text-blue-400"
              } ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
            >
              {loading ? (
                <Spinner />
              ) : u.isFollowing ? (
                "Đang theo dõi"
              ) : (
                "Theo dõi"
              )}
            </button>
          </div>
        );
      })}

      <p className="mt-10 text-xs text-[#a8a8a8]">© 2026 INSTAGRAM FROM F8</p>
    </div>
  );
}

export function HomePage() {
  const dispatch = useAppDispatch();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { posts, postLoading, hasMore, isFirstLoad } = useAppSelector(
    (s) => s.posts
  );
  const user = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    if (!sentinelRef.current || postLoading || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          dispatch(fetchNewsfeed());
        }
      },
      { threshold: 1 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [dispatch, postLoading, hasMore]);

  useEffect(() => {
    dispatch(resetNewsFeed());
    dispatch(fetchSuggested({ limit: 5 }));
  }, [dispatch]);

  if (isFirstLoad && postLoading) return <FullScreenLoader />;

  return (
    <div className="flex">
      <div className="w-full max-w-117.5 flex flex-col gap-6">
        {posts
          .filter((p) => p.userId)
          .map((post) => {
            const author = post.userId;
            return (
              <Card
                key={post._id}
                className="border-0 bg-transparent py-4 m-0 full gap-0"
              >
                <CardHeader className="gap-0 px-3 sm:px-5">
                  <div className="flex items-center gap-3 mb-3">
                    <Link to={`/user/${author._id}`}>
                      <UserAvatar
                        src={author.profilePicture}
                        name={author.username}
                        size={32}
                      />
                    </Link>
                    <div className="flex items-center gap-2">
                      <Link to={`/user/${author._id}`}>
                        <p className="font-semibold text-sm">
                          {author.username}
                        </p>
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        • {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        dispatch(
                          openPostOptionsModal({
                            postId: post._id,
                            ownerId: post.userId._id,
                            parentModal: null,
                          })
                        )
                      }
                      className="ml-auto cursor-pointer hover:scale-105"
                    >
                      <Ellipsis />
                    </button>
                  </div>
                </CardHeader>

                <CardContent className="px-3 h-full">
                  {post.mediaType === "image" && (
                    <img
                      src={getImageUrl(post.image)}
                      alt="post"
                      className="w-full aspect-square object-cover rounded-md"
                    />
                  )}
                  {post.mediaType === "video" && post.video && (
                    <video
                      src={getImageUrl(post.video)}
                      autoPlay
                      muted
                      loop
                      className="w-full h-full rounded-lg"
                    />
                  )}
                </CardContent>

                <CardFooter className="px-4 mt-1 flex flex-col items-start gap-2">
                  <div className="flex items-center w-full">
                    <div className="flex items-center gap-3 mt-0.5">
                      <div className="flex items-center">
                        <button
                          onClick={() => dispatch(toggleLikePost(post._id))}
                          className="p-1.5"
                        >
                          <Heart
                            className={`h-6 w-6 transition hover:scale-105 cursor-pointer ${
                              post.isLiked ? "fill-red-500 text-red-500" : ""
                            }`}
                          />
                        </button>
                        <span className="font-semibold text-sm">
                          {post.likes}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <button
                          className="p-1.5"
                          onClick={() => dispatch(openPostModal(post._id))}
                        >
                          <MessageCircle className="h-6 w-6 hover:scale-105 cursor-pointer" />
                        </button>
                        <span className="font-semibold text-sm">
                          {post.comments}
                        </span>
                      </div>
                      <button className="p-1.5">
                        <Send className="h-6 w-6 hover:scale-105 cursor-pointer" />
                      </button>
                    </div>
                    <button
                      onClick={() => dispatch(toggleSavePost(post._id))}
                      className="ml-auto cursor-pointer p-1.5"
                    >
                      <Bookmark
                        className={`w-6 h-6 hover:scale-105 ${
                          post.isSaved ? "fill-white" : ""
                        }`}
                      />
                    </button>
                  </div>
                  {post.caption && (
                    <p className="text-sm pl-1.5">
                      <Link
                        to={`/user/${author._id}`}
                        className="font-medium mr-1"
                      >
                        {author.username}
                      </Link>
                      {post.caption}
                    </p>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        <div ref={sentinelRef} className="h-10" />
      </div>

      <div className="ml-10 xl:ml-30 w-78.75 hidden lg:block">
        <div className="flex items-center gap-3">
          <Link to={user ? `/user/${user._id}` : "/"}>
            <UserAvatar
              src={user?.profilePicture}
              name={user?.username}
              size={44}
            />
          </Link>
          <div>
            <p className="text-sm font-semibold">{user?.username}</p>
            <p className="text-sm text-[#6a717a] dark:text-[#a8a8a8]">
              {user?.fullName}
            </p>
          </div>
        </div>
        <SuggestedSidebar />
      </div>
    </div>
  );
}

export function ExplorePage() {
  const dispatch = useAppDispatch();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const {
    explorePosts,
    exploreLoading,
    exploreHasMore,
    exploreFirstLoad,
  } = useAppSelector((s) => s.posts);

  useEffect(() => {
    if (!sentinelRef.current || exploreLoading || !exploreHasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          dispatch(fetchExplorePosts());
        }
      },
      { threshold: 1 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [dispatch, exploreLoading, exploreHasMore]);

  useEffect(() => {
    dispatch(resetExplore());
  }, [dispatch]);

  if (exploreLoading && exploreFirstLoad) return <FullScreenLoader />;

  return (
    <div className="w-full mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-px">
      {explorePosts.map((post) => (
        <div
          key={post._id}
          onClick={() => dispatch(openPostModal(post._id))}
          className="h-77 dark:bg-black overflow-hidden cursor-pointer"
        >
          {post.mediaType === "image" && (
            <div className="relative h-full">
              <img
                src={getImageUrl(post.image)}
                alt="explore"
                className="w-full h-full aspect-square object-cover hover:opacity-80"
              />
              <Images className="absolute top-3 right-3" />
            </div>
          )}
          {post.mediaType === "video" && post.video && (
            <div className="relative h-full">
              <video
                src={getImageUrl(post.video)}
                className="w-full h-full aspect-square object-contain"
                muted
                autoPlay
              />
              <Clapperboard className="absolute top-3 right-3" />
            </div>
          )}
        </div>
      ))}
      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}

export function ChatPlaceholderPage() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    return () => {
      dispatch(setCurrentConversation(null));
    };
  }, [dispatch]);

  return (
    <div className="pl-36 relative w-full h-full">
      <div className="absolute left-[50%] top-[50%] -translate-x-[50%] -translate-y-[50%] text-center">
        <MessageCircleMore size={96} className="mx-auto" />
        <h2 className="mt-4 text-xl">Tin nhắn của bạn</h2>
        <p className="text-[#6a717a] dark:text-[#a8a8a8] text-sm">
          Gửi ảnh và tin nhắn riêng tư cho bạn bè hoặc nhóm
        </p>
        <button
          onClick={() => dispatch(openNewMessageModal())}
          className="mt-4 text-sm font-semibold px-4 py-2 bg-[#4a5df9] rounded-lg cursor-pointer hover:bg-[#4a5df9]/80"
        >
          Gửi tin nhắn
        </button>
      </div>
    </div>
  );
}

export function DirectChatPage() {
  return <ChatView variant="page" />;
}

function ProfilePostGrid({ posts }: { posts: Post[] }) {
  const dispatch = useAppDispatch();
  if (!posts.length) {
    return (
      <p className="text-center text-gray-400 mt-10">Chưa có bài viết nào</p>
    );
  }
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-px mt-6">
      {posts.map((post) => (
        <div
          key={post._id}
          onClick={() => dispatch(openPostModal(post._id))}
          className="h-77 dark:bg-black overflow-hidden cursor-pointer"
        >
          {post.mediaType === "image" && post.image && (
            <div className="relative h-full">
              <img
                src={getImageUrl(post.image)}
                alt={post.caption || "post"}
                className="w-full h-full aspect-square object-cover hover:opacity-80"
              />
              <Images className="absolute top-3 right-3" />
            </div>
          )}
          {post.mediaType === "video" && post.video && (
            <div className="relative h-full">
              <video
                src={getImageUrl(post.video)}
                className="w-full h-full aspect-square object-contain hover:opacity-80"
                muted
              />
              <Clapperboard className="absolute top-3 right-3" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const FILTER_MAP: Record<"posts" | "saved" | "videos", string> = {
  posts: "all",
  saved: "saved",
  videos: "video",
};

function ProfileTabButton({
  icon,
  active,
  onClick,
}: {
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-2 border-b-2 cursor-pointer ${
        active
          ? "border-black dark:border-white dark:text-white"
          : "border-transparent text-gray-500"
      }`}
    >
      {icon}
    </button>
  );
}

export function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const profileUser = useAppSelector((s) => s.users.profileUser);
  const { profileLoading, followLoadingIds } = useAppSelector((s) => s.users);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab: "posts" | "saved" | "videos" = location.pathname.endsWith(
    "/saved"
  )
    ? "saved"
    : location.pathname.endsWith("/videos")
    ? "videos"
    : "posts";

  useEffect(() => {
    if (userId) dispatch(fetchProfileById(userId));
  }, [userId, dispatch]);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        setPostsLoading(true);
        setUserPosts(await fetchUserPostsApi(userId, FILTER_MAP[activeTab]));
      } finally {
        setPostsLoading(false);
      }
    })();
  }, [userId, activeTab]);

  const isMe = authUser?._id === profileUser?._id;
  if (profileLoading || !profileUser) return <FullScreenLoader />;

  const followLoading = followLoadingIds.includes(profileUser._id);

  return (
    <div className="w-full flex justify-center">
      <div className="w-full max-w-5xl md:px-6">
        <div className="flex flex-col sm:flex-row gap-3 md:gap-10 mb-8 items-center sm:items-start">
          <UserAvatar
            src={profileUser.profilePicture}
            name={profileUser.username}
            size={120}
            classes="sm:!w-[150px] sm:!h-[150px]"
          />
          <div className="space-y-2 md:space-y-3 w-100">
            <h2 className="text-xl sm:text-2xl font-bold text-center sm:text-left">
              {profileUser.username}
            </h2>
            <p>{profileUser.fullName}</p>
            <div className="flex justify-between sm:justify-start gap-2 md:gap-3 text-sm w-full">
              <span>
                <strong>{userPosts.length}</strong> bài viết
              </span>
              <span
                onClick={() => dispatch(openFollowersModal(profileUser._id))}
                className="cursor-pointer"
              >
                <strong>{profileUser.followersCount}</strong> người theo dõi
              </span>
              <span
                onClick={() => dispatch(openFollowingModal(profileUser._id))}
                className="cursor-pointer"
              >
                Đang theo dõi <strong>{profileUser.followingCount}</strong> người
                dùng
              </span>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              {profileUser.bio && <p>{profileUser.bio}</p>}
              {profileUser.website && (
                <a
                  href={profileUser.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  {profileUser.website}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mb-10 flex w-full gap-2 text-sm sm:text-base">
          {isMe ? (
            <>
              <Link
                to="/profile"
                className="h-11 dark:bg-[#25292e] rounded-xl w-full dark:hover:bg-[#2f3338] flex items-center justify-center"
              >
                Chỉnh sửa trang cá nhân
              </Link>
              <button className="h-11 dark:bg-[#25292e] rounded-xl w-full dark:hover:bg-[#2f3338]">
                Xem kho lưu trữ
              </button>
            </>
          ) : (
            <>
              <button
                disabled={followLoading}
                onClick={() =>
                  profileUser.isFollowing
                    ? dispatch(
                        unfollowUser({
                          targetUserId: profileUser._id,
                          authUserId: authUser?._id,
                        })
                      )
                    : dispatch(
                        followUser({
                          targetUserId: profileUser._id,
                          authUserId: authUser?._id,
                        })
                      )
                }
                className={`h-11 rounded-xl w-full flex items-center justify-center gap-2 transition ${
                  profileUser.isFollowing
                    ? "dark:bg-[#25292e] dark:hover:bg-[#2f3338]"
                    : "bg-blue-500 hover:bg-blue-600 text-white"
                } ${
                  followLoading
                    ? "opacity-70 cursor-not-allowed"
                    : "cursor-pointer"
                }`}
              >
                {followLoading ? (
                  <Spinner />
                ) : profileUser.isFollowing ? (
                  "Đang theo dõi"
                ) : (
                  "Theo dõi"
                )}
              </button>
              {profileUser.isFollowing && (
                <button
                  onClick={async () => {
                    try {
                      const conv = await dispatch(
                        fetchOrCreateConversation(profileUser._id)
                      ).unwrap();
                      dispatch(openMiniChat(conv._id));
                    } catch (e) {
                      console.error("Không thể mở cuộc trò chuyện:", e);
                    }
                  }}
                  className="h-11 dark:bg-[#25292e] rounded-xl w-full dark:hover:bg-[#2f3338] cursor-pointer"
                >
                  Gửi tin nhắn
                </button>
              )}
            </>
          )}
        </div>

        <div className="border-b flex justify-around sm:justify-center sm:gap-24 mt-6">
          <ProfileTabButton
            icon={<Grid3x3 size={24} />}
            active={activeTab === "posts"}
            onClick={() => navigate(`/user/${userId}`)}
          />
          <ProfileTabButton
            icon={<Bookmark size={24} />}
            active={activeTab === "saved"}
            onClick={() => navigate(`/user/${userId}/saved`)}
          />
          <ProfileTabButton
            icon={<ListVideo size={24} />}
            active={activeTab === "videos"}
            onClick={() => navigate(`/user/${userId}/videos`)}
          />
        </div>

        {postsLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-px mt-6">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="h-77 bg-[#1f1f1f] animate-pulse" />
            ))}
          </div>
        ) : (
          <ProfilePostGrid posts={userPosts} />
        )}
      </div>
    </div>
  );
}

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
];

const editProfileSchema = z.object({
  fullName: z
    .string()
    .min(2, "Họ tên tối thiểu 2 ký tự")
    .optional()
    .or(z.literal("")),
  bio: z.string().optional().or(z.literal("")),
  website: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional(),
  profilePicture: z
    .any()
    .optional()
    .refine(
      (files) =>
        !files || files.length === 0
          ? true
          : ALLOWED_AVATAR_TYPES.includes(files[0].type),
      "Chỉ chấp nhận ảnh jpg, jpeg, png, gif"
    )
    .refine(
      (files) =>
        !files || files.length === 0 ? true : files[0].size <= MAX_AVATAR_SIZE,
      "Dung lượng ảnh tối đa 5MB"
    ),
});

export function EditProfilePage() {
  const dispatch = useAppDispatch();
  const { user, updateLoading, error, isProfileUpdated } = useAppSelector(
    (s) => s.auth
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    control,
    reset,
    watch,
  } = useForm<z.infer<typeof editProfileSchema>>({
    resolver: zodResolver(editProfileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || "",
        bio: user.bio || "",
        website: user.website || "",
        gender: user.gender,
      });
    }
  }, [user, reset]);

  useEffect(() => {
    return () => {
      dispatch(resetProfileUpdated());
    };
  }, [dispatch]);

  const onSubmit = (data: z.infer<typeof editProfileSchema>) => {
    const fd = new FormData();
    if (data.fullName) fd.append("fullName", data.fullName);
    if (data.bio) fd.append("bio", data.bio);
    if (data.website) fd.append("website", data.website);
    if (data.gender) fd.append("gender", data.gender);
    if (data.profilePicture && data.profilePicture.length > 0) {
      fd.append("profilePicture", data.profilePicture[0]);
    }
    dispatch(updateProfile(fd));
  };

  const selectedFiles = watch("profilePicture");
  const hasNewFile = selectedFiles && selectedFiles.length > 0;
  const canSave = isDirty || hasNewFile;

  const avatarPreview = useMemo(() => {
    return selectedFiles?.length
      ? URL.createObjectURL(selectedFiles[0])
      : user?.profilePicture;
  }, [selectedFiles, user]);

  return (
    <div className="w-[70%] space-y-10 mx-auto">
      <h1 className="text-xl font-bold">Chỉnh sửa trang cá nhân</h1>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full space-y-6 dark:bg-zinc-900 px-5 py-6 rounded-2xl shadow-xl"
      >
        <div className="flex items-center gap-4 dark:bg-[#262626] p-4 rounded-3xl">
          <UserAvatar src={avatarPreview} name={user?.username} size={56} />
          <div className="flex flex-col">
            <span className="font-semibold">{user?.username}</span>
            <span className="text-sm">{user?.fullName}</span>
          </div>
          <label
            htmlFor="input-file"
            className="ml-auto text-sm font-semibold bg-[#4a5df9] cursor-pointer px-5 py-2 rounded-lg"
          >
            Đổi ảnh
          </label>
          <input
            id="input-file"
            type="file"
            accept="image/*"
            {...register("profilePicture")}
            hidden
          />
        </div>
        {errors.profilePicture && (
          <p className="text-red-500 text-xs">
            {errors.profilePicture.message?.toString()}
          </p>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium">Họ tên</label>
          <Input {...register("fullName")} placeholder="Họ và tên" />
          {errors.fullName && (
            <p className="text-red-500 text-xs">
              {errors.fullName.message?.toString()}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Tiểu sử</label>
          <Textarea {...register("bio")} placeholder="Tiểu sử" />
          {errors.bio && (
            <p className="text-red-500 text-xs">
              {errors.bio.message?.toString()}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Trang web</label>
          <Input {...register("website")} placeholder="Website" />
          {errors.website && (
            <p className="text-red-500 text-xs">
              {errors.website.message?.toString()}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Giới tính</label>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <Select
                key={field.value}
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Nam</SelectItem>
                  <SelectItem value="female">Nữ</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          {errors.gender && (
            <p className="text-red-500 text-xs">
              {errors.gender.message?.toString()}
            </p>
          )}
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}
        {isProfileUpdated && (
          <p className="text-green-500 text-sm text-center">
            Cập nhật thông tin thành công
          </p>
        )}

        <button
          type="submit"
          disabled={updateLoading || !canSave}
          className="block w-40 mx-auto mt-7 bg-[#3846b5] hover:bg-[#3846b5]/90 cursor-pointer px-4 py-2 rounded-lg disabled:bg-gray-600 disabled:text-zinc-400 disabled:pointer-events-none"
        >
          {updateLoading ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
      </form>
    </div>
  );
}

export function ExplorePeoplePage() {
  const dispatch = useAppDispatch();
  const { suggestedUsers, userLoading, followLoadingIds } = useAppSelector(
    (s) => s.users
  );
  const user = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    dispatch(fetchSuggested({ limit: 30 }));
  }, [dispatch]);

  return (
    <div className="min-h-screen w-full flex justify-center py-10 px-4">
      <div className="w-full max-w-3xl">
        <h1 className="text-xl font-semibold mb-6">Gợi ý theo dõi</h1>
        <Card className="rounded-2xl shadow-sm">
          <CardContent className="p-6">
            {userLoading ? (
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {suggestedUsers.map((u) => {
                  const loading = followLoadingIds.includes(u._id);
                  return (
                    <div
                      key={u._id}
                      className="flex items-center justify-between p-4 rounded-2xl border hover:shadow-md transition"
                    >
                      <div className="flex items-center gap-4">
                        <Link to={`/user/${u._id}`}>
                          <UserAvatar
                            src={u.profilePicture}
                            name={u.fullName}
                            size={48}
                          />
                        </Link>
                        <div>
                          <Link
                            to={`/user/${u._id}`}
                            className="font-semibold text-sm"
                          >
                            {u.username}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {u.fullName}
                          </p>
                        </div>
                      </div>
                      <button
                        disabled={loading}
                        onClick={() =>
                          u.isFollowing
                            ? dispatch(
                                unfollowUser({
                                  targetUserId: u._id,
                                  authUserId: user?._id,
                                })
                              )
                            : dispatch(
                                followUser({
                                  targetUserId: u._id,
                                  authUserId: user?._id,
                                })
                              )
                        }
                        className={`text-sm font-semibold px-4 py-1.5 rounded-xl transition ${
                          u.isFollowing
                            ? "bg-gray-200 text-gray-600"
                            : "bg-blue-500 text-white hover:bg-blue-600"
                        } ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
                      >
                        {loading
                          ? "Đang xử lý..."
                          : u.isFollowing
                          ? "Đang theo dõi"
                          : "Theo dõi"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
