/**
 * Small celebration effects for the gift CTAs (styles live in index.css under
 * "Motion system"). No dependencies: DOM particles animated with the Web Animations API.
 * Every effect is skipped when the user prefers reduced motion.
 */

const COLORS = ["#DA251C", "#E8463D", "#FFC94D", "#FFFFFF", "#FF8FA3", "#B51E17"];

const GIFT_SVG =
  '<svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true">' +
  '<path d="M32 17 C25 6,13 8,17 15 C19 19,27 18,32 17Z" fill="#B51E17"/>' +
  '<path d="M32 17 C39 6,51 8,47 15 C45 19,37 18,32 17Z" fill="#B51E17"/>' +
  '<rect x="10" y="18" width="44" height="12" rx="3" fill="#E8463D"/>' +
  '<rect x="13" y="30" width="38" height="26" rx="3" fill="#DA251C"/>' +
  '<rect x="29" y="18" width="6" height="38" fill="#B51E17"/></svg>';

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const canAnimate = () =>
  typeof document !== "undefined" && typeof Element !== "undefined" && "animate" in Element.prototype && !prefersReducedMotion();

/** Re-trigger a CSS animation class even if it is already applied. */
export function restartClass(el: Element, cls: string) {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

interface BurstOptions {
  count?: number;
  /** Angle of the cone in units of PI (1 = half circle). */
  spread?: number;
  /** Distance multiplier. */
  power?: number;
}

/** Burst of confetti and sparkles from a viewport point. */
export function confettiBurst(x: number, y: number, { count = 22, spread = 1.1, power = 1 }: BurstOptions = {}) {
  if (!canAnimate()) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "gift-confetti";
    p.setAttribute("aria-hidden", "true");
    const size = 5 + Math.random() * 5;
    Object.assign(p.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size * (Math.random() > 0.5 ? 1 : 0.45)}px`,
      background: COLORS[i % COLORS.length],
    });
    if (i % 5 === 0) {
      p.textContent = "✦";
      Object.assign(p.style, { background: "none", color: "#FFC94D", fontSize: "12px", width: "auto", height: "auto" });
    }
    document.body.appendChild(p);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
    const dist = (40 + Math.random() * 60) * power;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const anim = p.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx * 1.1}px, ${dy + 40 * power}px) rotate(${Math.random() * 540}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)" }
    );
    anim.onfinish = () => p.remove();
    anim.oncancel = () => p.remove();
  }
}

/** Confetti from the top third of an element. */
export function confettiFrom(el: Element | null, opts?: BurstOptions) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  confettiBurst(r.left + r.width / 2, r.top + r.height / 3, opts);
}

/** Big two-sided burst for moments like a placed order. */
export function celebrate() {
  if (typeof window === "undefined") return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  confettiBurst(w * 0.3, h * 0.4, { count: 30, spread: 1.4, power: 1.8 });
  confettiBurst(w * 0.7, h * 0.4, { count: 30, spread: 1.4, power: 1.8 });
}

/** Unwrap: the button springs, its gift lid pops off and confetti comes out. */
export function unwrapGift(btn: HTMLElement) {
  restartClass(btn, "gift-spring");
  if (!canAnimate()) return;
  btn.classList.add("gift-open");
  confettiFrom(btn.querySelector(".gift-icon") ?? btn);
  window.setTimeout(() => btn.classList.remove("gift-open"), 900);
}

/** Ribbon: a bow ties itself on top and a shine sweeps across. */
export function tieRibbon(btn: HTMLElement | null) {
  if (!btn) return;
  restartClass(btn, "gift-spring");
  if (!canAnimate()) return;
  restartClass(btn, "gift-tied");
  window.setTimeout(() => btn.classList.remove("gift-tied"), 1600);
}

/** The visible cart icon (CartSidebar trigger carries data-cart-target). */
function findCartTarget(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]"));
  return els.find((e) => e.getClientRects().length > 0) ?? null;
}

/** Whether a gift is currently flying to the cart (the cart then bumps when it lands). */
export function isFlyingToCart(): boolean {
  return typeof document !== "undefined" && !!document.querySelector(".gift-flyer");
}

/** Shake the cart icon and bounce its count badge. */
export function bumpCart() {
  const target = findCartTarget();
  if (target && !prefersReducedMotion()) restartClass(target, "cart-bump");
}

/** Fly to cart: a gift box arcs from the button into the cart icon, then the cart bumps. */
export function flyToCart(from: HTMLElement) {
  restartClass(from, "gift-spring");
  const target = findCartTarget();
  if (!target || !canAnimate()) return;

  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const sx = a.left + a.width / 2 - 14;
  const sy = a.top - 6;
  const dx = b.left + b.width / 2 - 14 - sx;
  const dy = b.top + b.height / 2 - 14 - sy;
  const lift = Math.min(-80, dy - 80);

  const g = document.createElement("div");
  g.className = "gift-flyer";
  g.setAttribute("aria-hidden", "true");
  g.innerHTML = GIFT_SVG;
  Object.assign(g.style, { left: `${sx}px`, top: `${sy}px` });
  document.body.appendChild(g);

  const anim = g.animate(
    [
      { transform: "translate(0, 0) scale(.6) rotate(0deg)", opacity: 0 },
      { transform: `translate(${dx * 0.15}px, -24px) scale(1.15) rotate(-10deg)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${dx * 0.55}px, ${lift}px) scale(1) rotate(12deg)`, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.45) rotate(0deg)`, opacity: 0.9 },
    ],
    { duration: 750, easing: "cubic-bezier(.45,0,.25,1)" }
  );
  anim.onfinish = () => {
    g.remove();
    bumpCart();
  };
  anim.oncancel = () => g.remove();
}
