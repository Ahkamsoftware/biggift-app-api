const API_URLS = {
  local: "http://localhost:8001",
  production: "https://api.biggift.in",
};

const apiEnv = (import.meta.env.VITE_API_ENV || "local") as keyof typeof API_URLS;

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  API_URLS[apiEnv] ||
  API_URLS.local;
