/**
 * CLIENT_URL can be a single origin or comma-separated list (e.g. local + Vercel production + preview).
 */
export function listClientOrigins(clientUrl: string): string[] {
  return clientUrl
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Value suitable for `cors({ origin })` in Express and Socket.io */
export function corsOriginConfig(origins: string[]): string | string[] {
  if (origins.length === 0) {
    return "*";
  }
  if (origins.length === 1) {
    return origins[0]!;
  }
  return origins;
}
