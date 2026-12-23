import axios from "axios";

const TOKEN_KEY = "mecandria_pos_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
});

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Attach bearer token to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global 401 handling: clear token and bounce to login (except on the login call itself).
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? "";
    if (status === 401 && !url.includes("/auth/login")) {
      setToken(null);
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

/** Extract a human-readable message from an axios error. */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length) {
      const first = detail[0];
      if (first?.msg) return `${first.loc?.slice(-1)[0] ?? ""}: ${first.msg}`.trim();
    }
    if (error.code === "ERR_NETWORK") return "Cannot reach the server. Is the backend running?";
  }
  return fallback;
}

/** Resolve a product image_url (relative /static path or absolute URL) to a loadable src. */
export function resolveImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const base = import.meta.env.VITE_API_BASE_URL || "";
  return `${base}${url}`;
}
