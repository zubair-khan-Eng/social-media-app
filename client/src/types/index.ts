export interface UserPublic {
  id: string;
  username: string;
  email?: string;
  avatarUrl: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  isOnline?: boolean;
  lastSeen?: string;
  createdAt?: string;
}

export interface PostCard {
  id: string;
  caption: string;
  imageUrl: string;
  imagePublicId: string;
  likesCount: number;
  liked: boolean;
  commentsCount: number;
  createdAt?: string;
  updatedAt?: string;
  author: {
    id: string;
    username: string;
    avatarUrl: string;
  };
}

export interface NotificationItem {
  id: string;
  type: "like" | "comment" | "follow" | "message";
  read: boolean;
  createdAt?: string;
  actor: {
    id: string;
    username: string;
    avatarUrl: string;
  } | null;
  post: {
    id: string;
    imageUrl: string;
    caption: string;
  } | null;
}

export interface ConversationSummary {
  id: string;
  lastMessageAt?: string;
  otherUser: {
    id: string;
    username: string;
    avatarUrl: string;
    isOnline: boolean;
  } | null;
  lastMessage: {
    text: string;
    senderId: string;
    createdAt?: string;
  } | null;
}

export interface MessageItem {
  id: string;
  text: string;
  createdAt?: string;
  sender: {
    id: string;
    username: string;
    avatarUrl: string;
  };
}
