import axios from "axios";

/**
 * Turn any API error into one readable sentence.
 * Handles FastAPI's `detail` (string, or a list of validation errors),
 * the app's `{ message }` / `{ error }` shapes, and network failures.
 */
export const apiErrorMessage = (error: unknown, fallback = "Something went wrong. Please try again."): string => {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return error.code === "ECONNABORTED"
        ? "The request timed out. Please try again."
        : "Can't reach the server. Check your connection and try again.";
    }
    const data = error.response.data as Record<string, unknown> | undefined;
    // This API's validation errors: { error: "Validation failed", details: [{ field, message }] }
    if (Array.isArray(data?.details) && data.details.length) {
      const msgs = (data.details as Array<{ message?: string; msg?: string }>)
        .map((d) => d?.message ?? d?.msg)
        .filter((m): m is string => typeof m === "string" && !!m);
      if (msgs.length) return msgs.join("; ");
    }
    const detail = data?.detail ?? data?.message ?? data?.error;
    if (typeof detail === "string" && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length) {
      return detail
        .map((d) => {
          if (typeof d === "string") return d;
          const item = d as { msg?: string; loc?: unknown[] };
          const field = Array.isArray(item.loc) ? item.loc.filter((x) => x !== "body").join(".") : "";
          return item.msg ? (field ? `${field}: ${item.msg}` : item.msg) : "";
        })
        .filter(Boolean)
        .join("; ") || fallback;
    }
  }
  if (typeof error === "string" && error) return error;
  return fallback;
};
