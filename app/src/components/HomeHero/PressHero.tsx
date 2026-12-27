import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { m, useAnimationFrame, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { ArrowRight } from "lucide-react";

const PHOTOS = ["notebook1", "bottle1", "polo1", "pen-set1", "briefcase1", "welcome-kit-thumb1", "shirt1"];
/** Width of one item plus its gap, in px. */
const STEP = 208;
const LOOP = PHOTOS.length * STEP;
const SPEED = 70;

/**
 * One copy of the belt. The plain and branded belts are identical and share one
 * position, so clipping each to its own half makes items change as they pass.
 */
function Belt({ x, badge }: { x: MotionValue<number>; badge?: string }) {
  return (
    <m.div className="flex w-max gap-4" style={{ x }}>
      {/* enough copies to cover very wide screens */}
      {Array.from({ length: 3 }, () => PHOTOS).flat().map((photo, i) => (
        <div key={i} className="relative h-48 w-48 shrink-0 overflow-hidden rounded-3xl border border-gray-200 bg-[#fff] shadow-lg">
          <img src={`/images/products/${photo}.jpg`} alt="" className="h-full w-full object-cover" />
          {badge && (
            <span className="absolute inset-x-3 bottom-3 truncate rounded-xl bg-[#DA251C] px-3 py-1.5 text-center text-sm font-bold text-white shadow-lg">{badge}</span>
          )}
        </div>
      ))}
    </m.div>
  );
}

/** Version 5: products ride through a press and come out carrying the visitor's name. */
export function PressHero() {
  const [company, setCompany] = useState("");
  const reduce = useReducedMotion();
  const x = useMotionValue(-STEP);
  const stamp = useMotionValue(0);
  const travelled = useRef(0);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    travelled.current = (travelled.current + (SPEED * delta) / 1000) % LOOP;
    x.set(travelled.current - LOOP);
    // the press comes down once for every item that passes
    const phase = (travelled.current % STEP) / STEP;
    stamp.set(Math.max(0, 1 - Math.abs(phase - 0.5) * 5) * 26);
  });

  const badge = company.trim() || "Your logo";

  return (
    <section className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-center overflow-hidden bg-gradient-to-b from-white to-brand-50 py-8">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Custom branding</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-6xl">
          Plain goes in. <span className="text-brand-600">Yours comes out.</span>
        </h1>
        <p className="mt-3 text-base text-gray-600 sm:text-lg">Type your company name and watch it land on every gift.</p>
        <div className="mx-auto mt-5 flex max-w-xl flex-col gap-3 sm:flex-row">
          <input
            value={company}
            maxLength={18}
            onChange={(e) => setCompany(e.target.value)}
            aria-label="Your company name"
            placeholder="Your company name"
            className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-5 text-gray-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          />
          <Link to="/brand-store#brand-store-form" className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
            Request Brand Store
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div aria-hidden="true" className="relative mt-10 h-72">
        <div className="absolute inset-x-0 bottom-10 h-48">
          <div className="absolute inset-0" style={{ clipPath: "inset(-40px 50% -40px 0)" }}><Belt x={x} /></div>
          <div className="absolute inset-0" style={{ clipPath: "inset(-40px 0 -40px 50%)" }}><Belt x={x} badge={badge} /></div>
        </div>
        {/* conveyor */}
        <div className="absolute inset-x-0 bottom-4 h-5 bg-gray-800" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 22px, rgb(255 255 255 / 0.25) 22px 26px)" }} />
        {/* the press */}
        <m.div className="absolute left-1/2 top-0 z-10 flex -translate-x-1/2 flex-col items-center" style={{ y: stamp }}>
          <span className="h-4 w-8 bg-gray-800" />
          <span className="rounded-2xl bg-brand-600 px-6 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-2xl">BIGGIFT</span>
        </m.div>
        <span className="absolute bottom-4 left-1/2 top-16 w-1 -translate-x-1/2 bg-brand-600 shadow-[0_0_24px_8px_rgba(218,37,28,0.35)]" />
      </div>
    </section>
  );
}

export default PressHero;
