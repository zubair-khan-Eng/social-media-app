import { useAppSelector } from "../store/hooks";

export function useAuth() {
  const { token, user, hydrated } = useAppSelector((s) => s.auth);
  return {
    isAuthenticated: Boolean(token && user),
    token,
    user,
    hydrated,
  };
}
