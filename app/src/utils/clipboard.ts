/**
 * Clipboard and Web Share helpers that work across browsers.
 *
 * - `navigator.clipboard` exists only in secure contexts (HTTPS or localhost),
 *   and `writeText` can reject (permission denied, document not focused,
 *   older Safari/WebViews). We fall back to the legacy textarea +
 *   `execCommand('copy')` technique in those cases.
 * - `navigator.share` exists mainly on mobile and Safari. It rejects with
 *   `AbortError` when the user closes the share sheet; that is not an error.
 *   Other failures (unsupported data, NotAllowedError) fall back to copying.
 */

function legacyCopy(text: string): boolean {
  if (typeof document === "undefined" || !document.body) return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  // Keep it out of view and stop iOS from zooming or scrolling to it.
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  textarea.style.pointerEvents = "none";

  const previousFocus = document.activeElement as HTMLElement | null;
  const selection = document.getSelection();
  // Clone it: the live Range changes when the textarea gets selected.
  const previousRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;

  document.body.appendChild(textarea);

  let ok = false;
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    // iOS Safari ignores select() on readonly fields, so select by range too.
    textarea.setSelectionRange(0, text.length);
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
    previousFocus?.focus?.({ preventScroll: true });
    if (previousRange && selection) {
      selection.removeAllRanges();
      selection.addRange(previousRange);
    }
  }
  return ok;
}

/** Copies text to the clipboard. Resolves to true on success; never throws. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy method.
    }
  }

  return legacyCopy(text);
}

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/**
 * Opens the native share sheet when available, otherwise copies `data.url`.
 * Never throws; the result tells the caller what feedback to show.
 */
export async function shareOrCopy(data: {
  title?: string;
  text?: string;
  url: string;
}): Promise<ShareResult> {
  const payload: ShareData = { url: data.url };
  if (data.title) payload.title = data.title;
  if (data.text) payload.text = data.text;

  const canShare =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    (typeof navigator.canShare !== "function" || navigator.canShare(payload));

  if (canShare) {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // NotAllowedError, TypeError and the like: fall back to copying.
    }
  }

  return (await copyToClipboard(data.url)) ? "copied" : "failed";
}
