/**
 * After a route change: jump (never glide, despite html scroll-behavior:smooth)
 * to the #hash target if there is one, else to the top.
 */
export function scrollForLocation(hash: string) {
  if (hash) {
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) {
      el.scrollIntoView({ block: "start", behavior: "instant" });
      return;
    }
  }
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}
