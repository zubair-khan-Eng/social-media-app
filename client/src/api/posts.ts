import { api } from "./client";
import type { PostCard } from "../types";

export async function getFeed(cursor?: string, limit = 15) {
  const { data } = await api.get<{ posts: PostCard[]; nextCursor: string | null }>(
    "/posts/feed",
    { params: { cursor, limit } }
  );
  return data;
}

export async function getExplore(cursor?: string, limit = 15) {
  const { data } = await api.get<{ posts: PostCard[]; nextCursor: string | null }>(
    "/posts/explore",
    { params: { cursor, limit } }
  );
  return data;
}

export async function searchPosts(q: string, limit = 20) {
  const { data } = await api.get<{ posts: PostCard[] }>("/posts/search", {
    params: { q, limit },
  });
  return data;
}

export async function getPost(id: string) {
  const { data } = await api.get<{ post: PostCard }>(`/posts/${id}`);
  return data;
}

export async function getUserPosts(userId: string, cursor?: string, limit = 15) {
  const { data } = await api.get<{ posts: PostCard[]; nextCursor: string | null }>(
    `/posts/user/${userId}`,
    { params: { cursor, limit } }
  );
  return data;
}

export async function createPost(caption: string, imageFile: File) {
  const form = new FormData();
  form.append("caption", caption);
  form.append("image", imageFile);
  const { data } = await api.post<{ post: PostCard }>("/posts", form);
  return data;
}

export async function deletePost(id: string) {
  await api.delete(`/posts/${id}`);
}

export async function likePost(id: string) {
  const { data } = await api.post<{ post: PostCard }>(`/posts/${id}/like`);
  return data;
}

export async function unlikePost(id: string) {
  const { data } = await api.delete<{ post: PostCard }>(`/posts/${id}/like`);
  return data;
}

export async function updatePostCaption(id: string, caption: string) {
  const { data } = await api.put<{ post: PostCard }>(`/posts/${id}`, { caption });
  return data;
}
