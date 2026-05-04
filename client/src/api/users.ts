import { api } from "./client";
import type { UserPublic } from "../types";

export async function getUser(id: string) {
  const { data } = await api.get<{
    user: UserPublic;
    isFollowing: boolean;
    isOwnProfile: boolean;
  }>(`/users/${id}`);
  return data;
}

export async function searchUsers(q: string, limit = 20) {
  const { data } = await api.get<{ users: UserPublic[] }>("/users/search", {
    params: { q, limit },
  });
  return data;
}

export async function getSuggestedUsers(limit = 20) {
  const { data } = await api.get<{ users: UserPublic[] }>("/users/suggestions", {
    params: { limit },
  });
  return data;
}

export async function followUser(id: string) {
  await api.post(`/users/${id}/follow`);
}

export async function unfollowUser(id: string) {
  await api.delete(`/users/${id}/follow`);
}

export async function updateProfile(body: { username?: string; bio?: string }) {
  const { data } = await api.put<{ user: UserPublic }>("/users/me", body);
  return data;
}

export async function updateAvatar(file: File) {
  const form = new FormData();
  form.append("avatar", file);
  const { data } = await api.put<{ user: UserPublic }>("/users/me/avatar", form);
  return data;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await api.put("/users/me/password", { currentPassword, newPassword });
}
