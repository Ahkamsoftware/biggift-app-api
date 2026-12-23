const API_URLS = {
  local: "http://localhost:8001",
  production: "https://biggift-app-api-production.up.railway.app",
};

const apiEnv = import.meta.env.VITE_API_ENV as keyof typeof API_URLS | undefined;
const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  (apiEnv ? API_URLS[apiEnv] : undefined) ||
  // Nothing configured: a production build must not silently call localhost.
  (import.meta.env.PROD ? API_URLS.production : API_URLS.local);

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");
