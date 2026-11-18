export interface User {
  _id: string;
  username: string;
  email?: string;
  fullName: string;
  profilePicture?: string;
  bio?: string;
  website?: string;
  gender?: "male" | "female" | "other";
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  isFollowing?: boolean;
  isVerified?: boolean;
}

export interface SearchHistoryItem {
  _id: string;
  userId?: string;
  searchedUserId: User;
  searchQuery?: string;
  createdAt?: string;
}

export interface Post {
  _id: string;
  userId: User;
  caption?: string;
  image?: string;
  video?: string;
  mediaType: "image" | "video";
  likes: number;
  likedBy: string[];
  isLiked?: boolean;
  comments: number;
  savedBy: string[];
  isSaved?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CommentItem {
  _id: string;
  postId: string;
  userId: User;
  content: string;
  parentCommentId: string | null;
  likes: number;
  likedBy: string[];
  isLiked?: boolean;
  likeLoading?: boolean;
  updateLoading?: boolean;
  replies: CommentItem[];
  repliesLoading?: boolean;
  repliesVisible?: boolean;
  repliesOffset?: number;
  repliesLimit?: number;
  repliesHasMore?: boolean;
  replyCreating?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string | User;
  recipientId: string;
  messageType: "text" | "image";
  content?: string;
  imageUrl?: string;
  isRead: boolean;
  createdAt: string;
  optimistic?: boolean;
  status?: "sending" | "sent" | "failed";
}

export interface Conversation {
  _id: string;
  participants: User[];
  lastMessage?: Message;
  lastMessageAt?: string;
  unreadCount: number;
}

export interface ApiError {
  message: string;
  status?: number;
}
