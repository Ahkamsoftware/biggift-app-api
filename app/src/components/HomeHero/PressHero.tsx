import React, { useRef, useState } from "react";
import { m, useAnimationFrame, useMotionValue, type MotionValue } from "motion/react";
import { ArrowRight } from "lucide-react";
import { E, HeroLink, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.press;
/** Width of one item plus its gap, in px. */
const STEP = 208;
const SPEED = 70;

/**
 * One copy of the belt. The plain and branded belts are identical and share one
 * position, so clipping each to its own half makes items change as they pass.
 */
function Belt({ x, items, badge }: { x: MotionValue<number>; items: { image: string }[]; badge?: string }) {
  const image = useHeroImage();
  // enough copies to cover very wide screens, however few items there are
  const copies = Math.ceil(3200 / (items.length * STEP)) + 1;
  return (
    <m.div className="flex w-max gap-4" style={{ x }}>
      {Array.from({ length: copies }, () => items.map((item, i) => ({ ...item, i }))).flat().map((item, n) => (
        <div key={n} className="relative h-48 w-48 shrink-0 overflow-hidden rounded-3xl border border-gray-200 bg-[#fff] shadow-lg">
          <img {...image(`items.${item.i}.image`, item.image, D.items[item.i % D.items.length].image)} alt="" className="h-full w-full object-cover" />
          {badge && (
            <span className="absolute inset-x-3 bottom-3 truncate rounded-xl bg-[#DA251C] px-3 py-1.5 text-center text-sm font-bold text-white shadow-lg">{badge}</span>
          )}
        </div>
      ))}
    </m.div>
  );
}

/** Version 5: products ride through a press and come out carrying the visitor's name. */
export function PressHero({ content: c = D }: { content?: HeroContent["press"] }) {
  const [company, setCompany] = useState("");
  const still = useHeroStill();
  const x = useMotionValue(-STEP);
  const stamp = useMotionValue(0);
  const travelled = useRef(0);
  const loop = c.items.length * STEP;

  useAnimationFrame((_, delta) => {
    if (still) return;
    travelled.current = (travelled.current + (SPEED * delta) / 1000) % loop;
    x.set(travelled.current - loop);
    // the press comes down once for every item that passes
    const phase = (travelled.current % STEP) / STEP;
    stamp.set(Math.max(0, 1 - Math.abs(phase - 0.5) * 5) * 26);
  });

  const badge = company.trim() || c.badgeText;

  return (
    <section className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-center overflow-hidden bg-gradient-to-b from-white to-brand-50 py-8">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600"><E p="eyebrow" v={c.eyebrow} /></p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-6xl">
          <E p="title" v={c.title} /> <span className="text-brand-600"><E p="highlight" v={c.highlight} /></span>
        </h1>
        <p className="mt-3 text-base text-gray-600 sm:text-lg"><E p="description" v={c.description} /></p>
        <div className="mx-auto mt-5 flex max-w-xl flex-col gap-3 sm:flex-row">
          <input
            value={company}
            maxLength={18}
            onChange={(e) => setCompany(e.target.value)}
            aria-label="Your company name"
            placeholder={c.placeholder}
            className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-5 text-gray-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          />
          <HeroLink to={c.primaryLink} className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
            <E p="primaryLabel" v={c.primaryLabel} />
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </HeroLink>
        </div>
      </div>

      <div className="relative mt-10 h-72">
        <div className="absolute inset-x-0 bottom-10 h-48">
          <div className="absolute inset-0" style={{ clipPath: "inset(-40px 50% -40px 0)" }}><Belt x={x} items={c.items} /></div>
          <div className="absolute inset-0" style={{ clipPath: "inset(-40px 0 -40px 50%)" }}><Belt x={x} items={c.items} badge={badge} /></div>
        </div>
        {/* conveyor */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-4 h-5 bg-gray-800" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 22px, rgb(255 255 255 / 0.25) 22px 26px)" }} />
        {/* the press */}
        <m.div className="absolute left-1/2 top-0 z-10 flex -translate-x-1/2 flex-col items-center" style={{ y: stamp }}>
          <span className="h-4 w-8 bg-gray-800" />
          <span className="whitespace-nowrap rounded-2xl bg-brand-600 px-6 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-2xl"><E p="stampText" v={c.stampText} /></span>
        </m.div>
        <span aria-hidden="true" className="absolute bottom-4 left-1/2 top-16 w-1 -translate-x-1/2 bg-brand-600 shadow-[0_0_24px_8px_rgba(218,37,28,0.35)]" />
      </div>
    </section>
  );
}

export default PressHero;
