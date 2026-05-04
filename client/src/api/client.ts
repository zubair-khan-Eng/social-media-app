import axios from "axios";
import { getStoredToken, clearStoredAuth } from "../utils/storage";

const baseURL = import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // FormData must not use application/json or bare multipart/form-data (needs boundary).
  if (config.data instanceof FormData) {
    const h = config.headers;
    if (h && typeof h === "object" && "delete" in h && typeof h.delete === "function") {
      h.delete("Content-Type");
    } else if (h && typeof h === "object") {
      delete (h as Record<string, unknown>)["Content-Type"];
      delete (h as Record<string, unknown>)["content-type"];
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg =
      err.response?.data?.message ??
      err.message ??
      "Something went wrong. Please try again.";
    const enhanced = err as typeof err & { userMessage?: string };
    enhanced.userMessage = typeof msg === "string" ? msg : "Request failed";
    if (err.response?.status === 401) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent("auth:logout"));
    }
    return Promise.reject(enhanced);
  }
);
