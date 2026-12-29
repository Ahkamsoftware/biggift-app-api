/**
 * Every error the app can show: its code, what BIGGY says, what it means and
 * whether the page retries by itself. Also remembers failed requests so a page
 * can tell *why* its data is missing and quote the server's request ID.
 */
import { AxiosError, type AxiosInstance } from "axios";
import { API_BASE_URL } from "@/config/apiConfig";

export type ErrorKind =
  | "offline" | "slow" | "unreachable" | "server" | "maintenance" | "busy"
  | "missing" | "forbidden" | "rejected" | "bad-data" | "crash" | "update" | "unknown";

export interface ErrorInfo {
  code: string;
  title: string;
  /** What BIGGY says out loud. */
  says: string;
  meaning: string;
  whatNext: string;
  /** Seconds to wait before each automatic retry; empty means the visitor decides. */
  retry: number[];
}

export const ERRORS: Record<ErrorKind, ErrorInfo> = {
  offline: {
    code: "BG-NET-01", title: "You're offline",
    says: "I can't find the internet! Check your Wi-Fi or mobile data.",
    meaning: "Your device is not connected to a network.",
    whatNext: "I'm watching the connection. The page reloads the moment you're back online.",
    retry: [],
  },
  slow: {
    code: "BG-NET-02", title: "That took too long",
    says: "I waited and waited, but the answer never arrived.",
    meaning: "The request timed out, usually because of a weak connection or a busy server.",
    whatNext: "I'll try again in 10 seconds, then in 30.",
    retry: [10, 30],
  },
  unreachable: {
    code: "BG-SRV-00", title: "Can't reach our server",
    says: "I knocked on the server's door and nobody answered.",
    meaning: "Your internet looks fine, but our server did not respond at all.",
    whatNext: "I'll knock again in 15, 30 and 60 seconds.",
    retry: [15, 30, 60],
  },
  server: {
    code: "BG-SRV-500", title: "Our server hit a problem",
    says: "Something broke on our side. It isn't anything you did.",
    meaning: "The server received the request but failed while preparing the data.",
    whatNext: "I'll try once more in 20 seconds.",
    retry: [20],
  },
  maintenance: {
    code: "BG-SRV-503", title: "We're briefly unavailable",
    says: "The server is restarting or under maintenance. Give us a moment!",
    meaning: "The service is temporarily down (502, 503 or 504).",
    whatNext: "I'll check again in 15, 30 and 60 seconds.",
    retry: [15, 30, 60],
  },
  busy: {
    code: "BG-API-429", title: "Too many requests",
    says: "Whoa, that was fast! Let's take a short breather.",
    meaning: "Too many requests came from your connection in a short time.",
    whatNext: "I'll try again in 30 seconds.",
    retry: [30, 60],
  },
  missing: {
    code: "BG-API-404", title: "We couldn't find that",
    says: "I looked in every box, but this one isn't here.",
    meaning: "The item was removed, the link is wrong, or the server does not offer this data.",
    whatNext: "Retrying won't help. Head back and pick something else.",
    retry: [],
  },
  forbidden: {
    code: "BG-API-403", title: "This needs permission",
    says: "That box is locked for your account.",
    meaning: "You are signed out, or your account is not allowed to see this.",
    whatNext: "Sign in with an account that has access.",
    retry: [],
  },
  rejected: {
    code: "BG-API-400", title: "The server didn't accept that",
    says: "I passed it on, but the server sent it back.",
    meaning: "The request was not in a form the server accepts.",
    whatNext: "Go back and try again. If it repeats, send us the reference.",
    retry: [],
  },
  "bad-data": {
    code: "BG-DATA-01", title: "The data arrived scrambled",
    says: "I got a reply, but I can't make sense of it.",
    meaning: "The server answered with something this page does not understand.",
    whatNext: "Reload in a minute. Our team needs to fix it if it continues.",
    retry: [],
  },
  crash: {
    code: "BG-APP-01", title: "Something went wrong on this page",
    says: "Oops! I tripped while setting up this page.",
    meaning: "The website itself failed to display this screen. Your data is safe.",
    whatNext: "Reload the page. It does not reload by itself, to avoid looping.",
    retry: [],
  },
  update: {
    code: "BG-APP-02", title: "A new version is ready",
    says: "We've just wrapped up something new!",
    meaning: "The website was updated while you had it open.",
    whatNext: "Reload once to get the new version.",
    retry: [],
  },
  unknown: {
    code: "BG-APP-00", title: "This didn't load",
    says: "Something didn't arrive, and I'm not sure why.",
    meaning: "The page could not get what it needed.",
    whatNext: "Try again.",
    retry: [],
  },
};

/* ── failed requests ─────────────────────────────────────────────── */

export interface Failure {
  url: string;
  status?: number;
  code?: string;
  /** Sent as X-Request-ID; the server prints it on every log line for the request. */
  requestId?: string;
  at: number;
}

const failures: Failure[] = [];
const FRESH_MS = 60_000;

const newId = () => Math.random().toString(36).slice(2, 10);

/** The latest recent failure whose URL contains `match`. */
export const lastFailure = (match: string) =>
  [...failures].reverse().find((f) => f.url.includes(match) && Date.now() - f.at < FRESH_MS);

export function watchRequests(client: AxiosInstance) {
  client.interceptors.request.use((config) => {
    const url = `${config.baseURL ?? ""}${config.url ?? ""}`;
    if (url.startsWith(API_BASE_URL) && url.includes("/api/")) {
      config.headers["X-Request-ID"] ??= `web-${newId()}`;
    }
    return config;
  });
  const record = (error: AxiosError) => {
    if (error.code === "ERR_CANCELED") return;
    failures.push({
      url: error.config?.url ?? "",
      status: error.response?.status,
      code: error.code,
      requestId: error.config?.headers?.["X-Request-ID"] as string | undefined,
      at: Date.now(),
    });
    if (failures.length > 30) failures.shift();
  };
  client.interceptors.response.use(
    (response) => {
      // A web page where data was expected (wrong API address, proxy error page)
      // would otherwise crash whichever screen tries to read it.
      if (response.config.url?.includes("/api/") && typeof response.data === "string" && /^\s*</.test(response.data)) {
        const error = new AxiosError("The server sent an unreadable reply", "BAD_DATA", response.config, response.request, response);
        record(error);
        throw error;
      }
      return response;
    },
    (error: AxiosError) => {
      record(error);
      return Promise.reject(error);
    },
  );
}

export function kindOf(failure: Failure | undefined, message = ""): ErrorKind {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  if (failure) {
    const { status, code } = failure;
    if (code === "BAD_DATA") return "bad-data";
    if (code === "ECONNABORTED" || code === "ETIMEDOUT") return "slow";
    if (!status) return "unreachable";
    if (status === 401 || status === 403) return "forbidden";
    if (status === 404) return "missing";
    if (status === 429) return "busy";
    if (status >= 502 && status <= 504) return "maintenance";
    if (status >= 500) return "server";
    if (status >= 400) return "rejected";
  }
  if (/timeout|timed out/i.test(message)) return "slow";
  if (/network error|reach the server|failed to fetch/i.test(message)) return "unreachable";
  if (/not found|404/i.test(message)) return "missing";
  return "unknown";
}

/** A lazy page file that no longer exists, usually after a new deploy. */
export const isChunkLoadError = (error: Error) =>
  /Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i
    .test(error?.message || "");
