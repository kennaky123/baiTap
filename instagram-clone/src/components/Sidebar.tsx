import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bookmark,
  ChevronLeft,
  Compass,
  Heart,
  House,
  Image as ImageIcon,
  Instagram,
  LogOut,
  Menu,
  MessageCircleHeart,
  Moon,
  Search,
  SquarePen,
  SquarePlus,
  Sun,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearAllSearchHistory,
  clearSearch,
  deleteSearchHistoryItem,
  fetchSearchHistory,
  saveSearchHistory,
  searchUsers,
} from "@/store/userSlice";
import { logoutUser } from "@/store/authSlice";
import {
  clearUnreadForConversation,
  setCurrentConversation,
} from "@/store/messageSlice";
import {
  closeModal,
  openChatListModal,
  openCreateModal,
  openNewMessageModal,
  openSearch,
} from "@/store/modalSlice";
import { useTheme } from "./ThemeProvider";
import { UserAvatar, UserSkeletonList } from "./ui";
import {
  formatRelativeTime,
  getOtherParticipant,
  useDebounce,
  useEscapeKey,
} from "@/lib/utils";
import type { Conversation } from "@/types";

export function SearchDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { searchResult, searchLoading, searchHistory } = useAppSelector(
    (s) => s.users
  );
  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
  const [query, setQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const debouncedQuery = useDebounce(query, 400);

  useEffect(() => {
    if (open) {
      setQuery("");
      setHasSearched(false);
      dispatch(clearSearch());
      dispatch(fetchSearchHistory());
    }
  }, [open, dispatch]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      dispatch(clearSearch());
      setHasSearched(false);
      return;
    }
    setHasSearched(true);
    dispatch(searchUsers(debouncedQuery));
  }, [debouncedQuery, dispatch]);

  useEscapeKey(open, onClose);

  if (!open) return null;

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 ${isMobile ? "bg-black/40" : "left-20"}`}
      />
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed z-50 bg-white dark:bg-[#0c1013] shadow-2xl ${
          isMobile
            ? "top-0 inset-x-0 max-h-[70vh] rounded-b-2xl overflow-auto"
            : "top-0 left-20 h-full w-100 border-r"
        }`}
      >
        <div className="pt-6 px-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Tìm kiếm</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-[#333]"
            >
              <X size={20} />
            </button>
          </div>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm"
            className="w-full rounded-full py-2 px-4 outline-none bg-[#f3f5f7] dark:bg-[#25292e]"
          />
          {searchLoading && <UserSkeletonList count={12} />}
          {!searchLoading && hasSearched && searchResult.length === 0 && (
            <p className="text-sm text-gray-400">Không tìm thấy kết quả</p>
          )}
        </div>

        <div className="mt-6">
          {searchResult.map((user) => (
            <Link
              key={user._id}
              to={`/user/${user._id}`}
              className="px-6 py-2.5 flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-[#333]"
              onClick={() => {
                dispatch(
                  saveSearchHistory({
                    searchedUserId: user._id,
                    searchQuery: query,
                  })
                );
                onClose();
              }}
            >
              <UserAvatar
                src={user.profilePicture}
                name={user.username}
                size={44}
              />
              <div>
                <p className="text-sm font-semibold">{user.username}</p>
                <p className="text-sm text-[#a8a8a8]">{user.fullName}</p>
              </div>
            </Link>
          ))}
        </div>

        {!query && searchHistory.length > 0 && (
          <div className={isMobile ? "p-3" : ""}>
            <div className="flex items-center justify-between px-6 mb-2">
              <p className="font-semibold">Mới đây</p>
              <button
                onClick={() => dispatch(clearAllSearchHistory())}
                className="text-sm font-semibold text-[#3143e3] dark:text-[#85a1ff]"
              >
                Xóa tất cả
              </button>
            </div>
            <div
              className={
                isMobile ? "bg-[#262626] rounded-2xl overflow-hidden" : ""
              }
            >
              {searchHistory.map((item) => (
                <div
                  key={item._id}
                  className="px-6 py-3 flex items-center justify-between hover:bg-gray-100 dark:hover:bg-[#333]"
                >
                  <Link
                    to={`/user/${item.searchedUserId._id}`}
                    className="flex gap-3 flex-1"
                    onClick={onClose}
                  >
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
                  </Link>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(deleteSearchHistoryItem(item._id));
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export function NotificationDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEscapeKey(open, onClose);
  if (!open) return null;
  return (
    <>
      <div
        onClick={onClose}
        className="fixed top-0 left-20 right-0 bottom-0 z-40"
      />
      <div className="fixed top-0 left-20 h-full w-100 z-50 bg-white dark:bg-[#0c1013] border-r border-[#dbdfe4] shadow-2xl dark:border-l dark:border-[#262626]">
        <div className="p-6 space-y-6">
          <h2 className="text-xl font-bold">Thông báo</h2>
          <div>Thông báo</div>
          <p>Coming soon...</p>
        </div>
      </div>
    </>
  );
}

function ThemeSwitchMenu({ onBack }: { onBack: () => void }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <div className="absolute bottom-20 left-4 z-50">
      <div className="w-72 rounded-xl bg-[#f8f9f9] dark:bg-[#25292e] shadow-lg">
        <div className="flex items-center gap-3 border-b border-[#3a3a3a] p-4">
          <button onClick={onBack} className="cursor-pointer hover:opacity-70">
            <ChevronLeft />
          </button>
          <span className="font-semibold">Chuyển chế độ</span>
          <div className="ml-auto">{isDark ? <Moon /> : <Sun />}</div>
        </div>
        <div className="flex items-center justify-between p-4">
          <span>Chế độ tối</span>
          <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className={`relative h-6 w-11 rounded-full transition ${
              isDark ? "bg-blue-500" : "bg-gray-500"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                isDark ? "left-5" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

export function MoreOptionsMenu({
  open,
  onClose,
  userId,
}: {
  open: boolean;
  onClose: () => void;
  userId?: string;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [view, setView] = useState<"main" | "theme">("main");
  useEscapeKey(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-transparent" onClick={onClose} />
      {view === "main" && (
        <div className="absolute w-72 bottom-20 left-4 bg-[#f8f9f9] dark:bg-[#25292e] shadow-lg rounded-2xl px-2 py-3">
          <button
            onClick={() => {
              navigate(`/user/${userId}/saved`);
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-lg p-3 cursor-pointer hover:bg-[#f3f3f3] dark:hover:bg-[#37383a]"
          >
            <Bookmark />
            <span>Bài viết đã lưu</span>
          </button>
          <button
            onClick={() => setView("theme")}
            className="flex w-full items-center gap-3 rounded-lg p-3 cursor-pointer hover:bg-[#f3f3f3] dark:hover:bg-[#37383a]"
          >
            <Moon />
            <span>Chuyển chế độ</span>
          </button>
          <button
            onClick={async () => {
              await dispatch(logoutUser());
              navigate("/login", { replace: true });
            }}
            className="flex w-full items-center gap-3 rounded-lg p-3 cursor-pointer hover:bg-[#f3f3f3] text-red-500 dark:hover:bg-[#37383a]"
          >
            <LogOut />
            <span>Đăng xuất</span>
          </button>
        </div>
      )}
      {view === "theme" && <ThemeSwitchMenu onBack={() => setView("main")} />}
    </div>
  );
}

export function ChatSidebarDrawer({
  open,
}: {
  open: boolean;
  onClose?: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { conversations, conversationsLoading, currentConversation } =
    useAppSelector((s) => s.messages);
  const user = useAppSelector((s) => s.auth.user);

  const handleSelectConversation = (conv: Conversation) => {
    dispatch(setCurrentConversation(conv));
    dispatch(clearUnreadForConversation(conv._id));
    navigate(`/direct/${conv._id}`);
  };

  if (!open || !user) return null;
  const validConversations = conversations.filter(
    (c) => !!getOtherParticipant(c, user._id)
  );

  return (
    <div className="fixed top-20 bottom-14 border-t sm:top-0 sm:left-20 w-full sm:h-full md:w-60 lg:w-80 xl:w-100 z-50 border-r border-[#dbdfe4] shadow-2xl dark:border-[#262626] dark:border-l bg-white dark:bg-[#0c1014]">
      <div className="w-full sm:w-[90%] md:w-full p-5 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xl font-bold">{user.username}</span>
          <button
            className="cursor-pointer hover:opacity-70"
            onClick={() => dispatch(openNewMessageModal())}
          >
            <SquarePen />
          </button>
        </div>
        <input
          placeholder="Tìm kiếm"
          className="-ml-2 w-full rounded-full py-2 px-4 outline-none bg-[#f3f5f7] dark:bg-[#25292e]"
        />
      </div>
      <div className="font-semibold mb-2 px-6">Tin nhắn</div>
      <div className="space-y-2 w-full">
        {conversationsLoading ? (
          <div className="ml-6 mt-3">
            <UserSkeletonList count={6} />
          </div>
        ) : validConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
            <ImageIcon size={40} className="mb-3 opacity-60" />
            <p className="text-sm">Bạn chưa có cuộc trò chuyện nào</p>
            <button
              onClick={() => dispatch(openNewMessageModal())}
              className="mt-3 text-sm font-semibold text-blue-500 hover:underline"
            >
              Bắt đầu trò chuyện
            </button>
          </div>
        ) : (
          validConversations.map((conv) => {
            const other = getOtherParticipant(conv, user._id);
            return (
              <div
                key={conv._id}
                onClick={() => handleSelectConversation(conv)}
                className={`flex items-center gap-3 px-3 lg:px-6 py-2.5 cursor-pointer ${
                  currentConversation?._id === conv._id
                    ? "bg-gray-200 dark:bg-[#2a2a2a]"
                    : "hover:bg-gray-100 dark:hover:bg-[#333]"
                }`}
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
                  <div className="flex gap-1">
                    <p className="flex gap-1.5 text-xs text-[#6a717a] dark:text-[#a8a8a8] truncate">
                      {conv.lastMessage ? (
                        <>
                          {conv.lastMessage.senderId === user._id && (
                            <span className="font-medium">Bạn: </span>
                          )}
                          {conv.lastMessage.messageType === "image" ? (
                            <span className="flex items-center gap-1">
                              <ImageIcon size={14} />
                              <span>Ảnh</span>
                            </span>
                          ) : (
                            conv.lastMessage.content
                          )}
                        </>
                      ) : (
                        "Bắt đầu trò chuyện"
                      )}
                    </p>
                    {conv.lastMessageAt && (
                      <span className="text-xs text-[#6a717a] dark:text-[#a8a8a8] whitespace-nowrap">
                        · {formatRelativeTime(conv.lastMessageAt)}
                      </span>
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

function SidebarButton({
  icon,
  label,
  isActive,
  isCollapsed,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center lg:justify-start rounded-lg p-3 transition hover:bg-[#f3f3f3] dark:hover:bg-[#25282c] cursor-pointer ${
        isCollapsed ? "w-15 justify-center! p-2" : "gap-4"
      } ${isActive ? "font-bold bg-[#cbcbcb] dark:bg-[#25292e]" : ""}`}
    >
      {icon}
      {!isCollapsed && <span className="hidden lg:inline">{label}</span>}
    </button>
  );
}

function SidebarNavLink({
  to,
  icon,
  label,
  disableActive,
  onNavigate,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  disableActive: boolean;
  onNavigate: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center justify-center lg:justify-start rounded-lg p-3 transition hover:bg-[#f3f3f3] dark:hover:bg-[#25282c] ${
          disableActive ? "w-15 justify-center!" : "gap-4"
        } ${isActive && !disableActive ? "font-bold" : ""}`
      }
    >
      {icon}
      {!disableActive && <span className="hidden lg:inline">{label}</span>}
    </NavLink>
  );
}

function SidebarChatLink({
  to,
  icon,
  label,
  isActive,
  isCollapsed,
  onToggle,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onToggle}
      className={`flex items-center justify-center lg:justify-start rounded-lg p-3 transition hover:bg-[#f3f3f3] dark:hover:bg-[#25282c] cursor-pointer ${
        isCollapsed ? "w-15 justify-center! p-2" : "gap-4"
      } ${isActive ? "font-bold bg-[#cbcbcb] dark:bg-[#25292e]" : ""}`}
    >
      <span>{icon}</span>
      {!isCollapsed && <span className="hidden lg:inline">{label}</span>}
    </NavLink>
  );
}

export function Sidebar() {
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const dispatch = useAppDispatch();
  const activeModal = useAppSelector((s) => s.modals.activeModal);
  const user = useAppSelector((s) => s.auth.user);
  const location = useLocation();
  const isChatPath =
    location.pathname === "/chat" || location.pathname.startsWith("/direct/");
  const currentPanel = activePanel ?? (isChatPath ? "chat" : null);

  const togglePanel = (name: string) => {
    setActivePanel((prev) => (prev === name ? null : name));
  };
  const closePanels = () => setActivePanel(null);
  const closeSearchAll = () => {
    setActivePanel(null);
    dispatch(closeModal());
  };

  const isCollapsed =
    currentPanel === "search" ||
    currentPanel === "notification" ||
    currentPanel === "chat";

  useEffect(() => {
    if (!isChatPath) setActivePanel(null);
  }, [isChatPath]);

  useEffect(() => {
    if (activeModal === "search") setActivePanel("search");
    if (activeModal === null) setActivePanel(null);
  }, [activeModal]);

  return (
    <>
      <aside
        className={`hidden sm:flex sm:fixed top-0 left-0 h-screen sm:w-20 lg:w-60 xl:w-72 pt-4 pb-6 px-3 z-40 flex-col ${
          isCollapsed
            ? ""
            : "border-r border-[#dbdfe4] dark:border-[#262626] shadow-2xl"
        }`}
      >
        {isCollapsed ? (
          <NavLink
            to="/"
            className="m-4"
            onClick={() => setActivePanel(null)}
          >
            <Instagram />
          </NavLink>
        ) : (
          <Link to="/" onClick={() => setActivePanel(null)} className="m-4">
            <Instagram className="lg:hidden" />
            <img
              src="/icons/logo.svg"
              alt="Instagram"
              className="hidden dark:lg:block w-30"
            />
            <img
              src="/icons/logo-light.svg"
              alt="Instagram"
              className="hidden lg:block dark:hidden w-30"
            />
          </Link>
        )}

        <nav className="flex flex-col gap-2 mt-4">
          <SidebarNavLink
            to="/"
            icon={<House />}
            label="Trang chủ"
            disableActive={isCollapsed}
            onNavigate={closePanels}
          />
          <SidebarButton
            icon={<Search />}
            label="Tìm kiếm"
            isActive={currentPanel === "search"}
            isCollapsed={isCollapsed}
            onClick={() => togglePanel("search")}
          />
          <SidebarNavLink
            to="/explore"
            icon={<Compass />}
            label="Khám phá"
            disableActive={isCollapsed}
            onNavigate={closePanels}
          />
          <SidebarChatLink
            to="/chat"
            icon={<MessageCircleHeart />}
            label="Tin nhắn"
            isActive={currentPanel === "chat"}
            isCollapsed={isCollapsed}
            onToggle={() => togglePanel("chat")}
          />
          <SidebarButton
            icon={<Heart />}
            label="Thông báo"
            isActive={currentPanel === "notification"}
            isCollapsed={isCollapsed}
            onClick={() => togglePanel("notification")}
          />
          <SidebarButton
            icon={<SquarePlus />}
            label="Tạo"
            isActive={false}
            isCollapsed={isCollapsed}
            onClick={() => dispatch(openCreateModal())}
          />
          <SidebarNavLink
            to={user ? `/user/${user._id}` : "/"}
            icon={
              <UserAvatar
                src={user?.profilePicture}
                name={user?.username}
                size={24}
              />
            }
            label="Trang cá nhân"
            disableActive={isCollapsed}
            onNavigate={closePanels}
          />
        </nav>

        <div className="mt-auto pt-4 w-full justify-center lg:justify-start">
          <SidebarButton
            icon={<Menu />}
            label="Xem thêm"
            isActive={activePanel === "option"}
            isCollapsed={isCollapsed}
            onClick={() => togglePanel("option")}
          />
        </div>
      </aside>

      <SearchDrawer
        open={activeModal === "search" || currentPanel === "search"}
        onClose={closeSearchAll}
      />
      <NotificationDrawer
        open={currentPanel === "notification"}
        onClose={closePanels}
      />
      <MoreOptionsMenu
        open={activePanel === "option"}
        onClose={closePanels}
        userId={user?._id}
      />
      <ChatSidebarDrawer open={currentPanel === "chat"} onClose={closePanels} />
    </>
  );
}

export function MobileHeader() {
  const dispatch = useAppDispatch();
  return (
    <header className="mb-10 fixed top-0 left-0 right-0 z-50 flex sm:hidden items-center justify-between px-4 h-14 bg-white dark:bg-[#0c1014]">
      <Link to="/">
        <img
          src="/icons/logo.svg"
          alt="Instagram"
          className="hidden dark:block h-8"
        />
        <img
          src="/icons/logo-light.svg"
          alt="Instagram"
          className="block dark:hidden h-8"
        />
      </Link>
      <button
        onClick={() => dispatch(openSearch())}
        className="flex items-center max-w-85 gap-2 dark:bg-[#262626] rounded-full px-4 py-1.5 flex-1 mx-3 sm:mx-8"
      >
        <Search size={16} className="opacity-70" />
        <span className="text-sm opacity-70">Tìm kiếm</span>
      </button>
      <Heart />
    </header>
  );
}

export function MobileBottomNav() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex sm:hidden items-center justify-around h-14 border-t border-[#262626] bg-white dark:bg-[#0c1014]">
      <NavLink to="/">
        <House />
      </NavLink>
      <NavLink to="/explore">
        <Compass />
      </NavLink>
      <button onClick={() => dispatch(openCreateModal())}>
        <SquarePlus />
      </button>
      <button onClick={() => dispatch(openChatListModal())}>
        <MessageCircleHeart />
      </button>
      <NavLink to={user ? `/user/${user._id}` : "/"}>
        <UserAvatar
          src={user?.profilePicture}
          name={user?.username}
          size={24}
        />
      </NavLink>
    </nav>
  );
}
