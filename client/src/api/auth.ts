import { api } from "./client";
import type { UserPublic } from "../types";

export async function login(email: string, password: string): Promise<{ token: string; user: UserPublic }> {
  const { data } = await api.post<{ token: string; user: UserPublic }>("/auth/login", {
    email,
    password,
  });
  return data;
}

export async function register(
  username: string,
  email: string,
  password: string
): Promise<{ token: string; user: UserPublic }> {
  const { data } = await api.post<{ token: string; user: UserPublic }>("/auth/register", {
    username,
    email,
    password,
  });
  return data;
}

export async function fetchMe(): Promise<{ user: UserPublic }> {
  const { data } = await api.get<{ user: UserPublic }>("/auth/me");
  return data;
}
