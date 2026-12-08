/**
 * Installable-app (PWA) support.
 *
 * Chrome, Edge and Samsung Internet fire `beforeinstallprompt` once the page is
 * installable; we keep that event so an "Install app" button can show the
 * browser's own install dialog later, which then puts the app on the home screen.
 * Safari (iPhone/iPad/Mac) and Firefox have no such event: the button explains
 * the manual "Add to Home Screen" steps there instead.
 *
 * initPwa() must run before React mounts, because the event can fire early.
 */
import { useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type AppKind = "customer" | "employee";

const MANIFESTS: Record<AppKind, string> = {
  customer: "/manifest.webmanifest",
  employee: "/manifest-employee.webmanifest",
};

type State = { canPrompt: boolean; installed: boolean };

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let state: State = { canPrompt: false, installed: false };
const listeners = new Set<() => void>();

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** True when the page is already running as the installed app. */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // iOS Safari
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as a Mac with touch.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function isSafariDesktop(): boolean {
  const ua = navigator.userAgent;
  return /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua) && navigator.maxTouchPoints <= 1;
}

/** Point <link rel="manifest"> at the customer or employee app. */
export function setAppManifest(kind: AppKind) {
  if (typeof document === "undefined") return;
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (link && link.getAttribute("href") !== MANIFESTS[kind]) link.setAttribute("href", MANIFESTS[kind]);
}

export function initPwa() {
  if (typeof window === "undefined") return;

  // Employee portal pages install the employee app (opens on the employee dashboard).
  const path = window.location.pathname;
  setAppManifest(path.startsWith("/client-employee") || path.startsWith("/login/employee") ? "employee" : "customer");

  setState({ installed: isStandalone() });

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    setState({ canPrompt: true });
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    setState({ canPrompt: false, installed: true });
  });

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("[pwa] service worker not registered", err));
    });
  }
}

/** Shows the browser's install dialog. Returns null when the browser has none to show. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | null> {
  const evt = deferredPrompt;
  if (!evt) return null;
  // A prompt event can be used only once.
  deferredPrompt = null;
  setState({ canPrompt: false });
  await evt.prompt();
  const { outcome } = await evt.userChoice;
  if (outcome === "accepted") setState({ installed: true });
  return outcome;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function usePwaInstall(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
