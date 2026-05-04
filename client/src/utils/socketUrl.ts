/** Origin used by Socket.io client: explicit env, or derived from `VITE_API_URL`, or current site (dev proxy). */
export function resolveSocketOrigin(): string {
  const explicit = import.meta.env.VITE_SOCKET_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }
  const api = import.meta.env.VITE_API_URL?.trim() ?? "";
  if (api.startsWith("http")) {
    try {
      return new URL(api).origin;
    } catch {
      /* fall through */
    }
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "";
}
