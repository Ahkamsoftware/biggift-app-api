/** The home page hero, as chosen by the admin. */
import React, { useEffect, useState } from "react";
import { heroApi } from "@/api/heroApi";
import { BannerHero } from "./BannerHero";
import { versionById } from "./registry";
import { DEFAULTS, type PublicHero, type VersionId } from "./types";

const CACHE_KEY = "biggift-home-hero";
const VISIT_KEY = "biggift-home-hero-visit";
/** How long to wait for the latest choice before showing the last one seen. */
const PATIENCE_MS = 1500;

const FALLBACK: PublicHero = { mode: "single", strategy: null, versions: ["current"], content: { current: DEFAULTS.versions.current } };

// kept while the tab is open, so coming back to the home page is instant
let lastSeen: PublicHero | null = null;
let visit: number | null = null;

const isHero = (value: unknown): value is PublicHero => {
  const hero = value as { mode?: string; slides?: unknown; versions?: unknown } | null;
  return Array.isArray(hero?.mode === "seasonal" ? hero?.slides : hero?.versions);
};

function readCache(): PublicHero | null {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return isHero(value) ? value : null;
  } catch {
    return null;
  }
}

/** Counts full page loads; moving around inside the site keeps the same number. */
function visitNumber() {
  if (visit === null) {
    visit = 0;
    try {
      visit = Math.max(0, Math.floor(Number(localStorage.getItem(VISIT_KEY)) || 0));
      localStorage.setItem(VISIT_KEY, String(visit + 1));
    } catch {
      /* private browsing: everyone starts with the first */
    }
  }
  return visit;
}

function useHero() {
  const [hero, setHero] = useState<PublicHero | null>(lastSeen);

  useEffect(() => {
    let alive = true;
    let settled = !!lastSeen;
    const show = (value: PublicHero) => {
      if (!alive || settled) return;
      settled = true;
      setHero(value);
    };
    const patience = setTimeout(() => {
      const cached = readCache();
      if (cached) show(cached);
    }, PATIENCE_MS);

    heroApi
      .getPublic()
      .then((value) => {
        if (!isHero(value)) throw new Error("unexpected response");
        lastSeen = value;
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(value));
        } catch {
          /* storage full or blocked */
        }
        // if something older is already on screen, leave it: no swapping under the reader
        show(value);
      })
      .catch(() => show(readCache() ?? FALLBACK));

    return () => {
      alive = false;
      clearTimeout(patience);
    };
  }, []);

  return hero;
}

export function HomeHeroSlot() {
  const hero = useHero();

  if (!hero) return <section aria-busy="true" aria-label="Loading" className="h-[calc(100svh-6rem)] min-h-[36rem] bg-white" />;

  if (hero.mode === "seasonal") return <BannerHero slides={hero.slides} seconds={hero.slideSeconds} />;

  const known = hero.versions.filter((id) => versionById(id));
  const id: VersionId = (known.length > 1 && hero.strategy === "per_visit" ? known[visitNumber() % known.length] : known[0]) ?? "current";
  const { Component } = versionById(id)!;
  return (
    <div data-hero-version={id}>
      <Component key={id} content={{ ...DEFAULTS.versions[id], ...hero.content?.[id] }} />
    </div>
  );
}

export default HomeHeroSlot;
