import { api } from "./client";

export interface CommentDto {
  id: string;
  text: string;
  createdAt?: string;
  author: { id: string; username: string; avatarUrl: string };
}

export async function getComments(postId: string, cursor?: string, limit = 30) {
  const { data } = await api.get<{ comments: CommentDto[]; nextCursor: string | null }>(
    `/posts/${postId}/comments`,
    { params: { cursor, limit } }
  );
  return data;
}

export async function addComment(postId: string, text: string) {
  const { data } = await api.post<{ comment: CommentDto }>(`/posts/${postId}/comments`, {
    text,
  });
  return data;
}

export async function deleteComment(commentId: string) {
  await api.delete(`/comments/${commentId}`);
}
