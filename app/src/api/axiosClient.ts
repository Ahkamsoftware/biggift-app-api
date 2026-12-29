import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/config/apiConfig';
import { watchRequests } from '@/lib/errors';
import {
  REFRESH_ENDPOINTS,
  SESSION_EXPIRED_EVENT,
  clearSession,
  getSession,
  updateTokens,
} from '@/lib/session';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

/** Uploads get a longer timeout: 10s is too short for files on mobile networks. */
export const UPLOAD_TIMEOUT_MS = 120000;

axiosClient.interceptors.request.use((config) => {
  const session = getSession();
  if (session?.token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.timeout = Math.max(config.timeout ?? 0, UPLOAD_TIMEOUT_MS);
  }
  return config;
});

// ---- 401 handling: refresh once, retry, else end the session ----

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const session = getSession();
  if (!session?.role || !session.refreshToken) return null;
  try {
    // Plain axios: must not go through this interceptor again.
    const res = await axios.post(
      `${API_BASE_URL}${REFRESH_ENDPOINTS[session.role]}`,
      { refresh_token: session.refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 10000 }
    );
    const body = res.data?.data || res.data || {};
    const token: string | undefined = body.access_token || res.data?.access_token;
    if (!token) return null;
    updateTokens(token, body.refresh_token || res.data?.refresh_token);
    return token;
  } catch {
    return null;
  }
}

function endSession() {
  const role = getSession()?.role ?? null;
  clearSession();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { role } }));
  }
}

const isAuthEndpoint = (url?: string) => !!url && /\/api\/v1\/auth\//.test(url);

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && config && !config._retried && !isAuthEndpoint(config.url) && getSession()) {
      config._retried = true;
      refreshInFlight ??= refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
      const token = await refreshInFlight;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return axiosClient(config as AxiosRequestConfig);
      }
      endSession();
    }

    if (import.meta.env.DEV) {
      console.error('API Error:', status ?? error.code, config?.url);
    }
    return Promise.reject(error);
  }
);

// after the 401 handling, so only final failures are recorded
watchRequests(axiosClient);
watchRequests(axios); // calls that use axios directly

export default axiosClient;
