import DOMPurify from "dompurify";

/**
 * Cleans CMS-authored rich text before it is rendered with
 * dangerouslySetInnerHTML. Keeps formatting, links, images, lists and tables;
 * removes scripts, event handlers, iframes, forms and javascript: URLs.
 */
const CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input", "button", "textarea", "select"],
  FORBID_ATTR: ["style"],
  ALLOW_DATA_ATTR: false,
};

let hooked = false;
function ensureHooks() {
  if (hooked) return;
  hooked = true;
  // Links that open a new tab must not get access to window.opener.
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("target") === "_blank") {
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
}

export function sanitizeRichHtml(html: unknown): string {
  if (typeof html !== "string" || !html) return "";
  ensureHooks();
  return DOMPurify.sanitize(html, CONFIG) as string;
}

/** Shorthand for `dangerouslySetInnerHTML={safeHtml(value)}`. */
export const safeHtml = (html: unknown) => ({ __html: sanitizeRichHtml(html) });
