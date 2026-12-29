import React, { useRef, useState } from "react";
import { m, useAnimationFrame, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { ArrowRight, Lightbulb, LightbulbOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { E, HeroLink, useHeroEdit, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.spotlight;

/** Where each hidden gift sits, as percentages of the stage. */
const SPOTS = [
  "left-[4%] top-[7%] -rotate-6",
  "left-[22%] top-[4%] rotate-3 max-lg:hidden",
  "right-[5%] top-[8%] rotate-6",
  "left-[11%] top-[41%] rotate-3 max-lg:hidden",
  "right-[9%] top-[43%] -rotate-3 max-lg:hidden",
  "left-[6%] bottom-[14%] rotate-6",
  "right-[22%] bottom-[5%] -rotate-3 max-lg:hidden",
  "right-[6%] bottom-[14%] -rotate-6",
];

/** Version 9: a dark stage; the pointer is a spotlight that finds the gifts. */
export function SpotlightHero({ content: c = D }: { content?: HeroContent["spotlight"] }) {
  const image = useHeroImage();
  const { editing } = useHeroEdit();
  const reduce = useHeroStill();
  const [lightsOn, setLightsOn] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const movedAt = useRef(-Infinity);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 120, damping: 22 });
  const y = useSpring(rawY, { stiffness: 120, damping: 22 });
  const darkness = useMotionTemplate`radial-gradient(circle min(34vmin, 17rem) at ${x}px ${y}px, rgb(8 8 12 / 0) 0%, rgb(8 8 12 / 0.1) 55%, rgb(8 8 12 / 0.95) 100%)`;
  const lit = lightsOn || reduce;

  // when nobody is pointing, the light wanders on its own
  useAnimationFrame((time) => {
    if (reduce || !stage.current || performance.now() - movedAt.current < 2500) return;
    const { clientWidth: w, clientHeight: h } = stage.current;
    rawX.set(w * (0.5 + 0.4 * Math.sin(time / 1900)));
    rawY.set(h * (0.5 + 0.36 * Math.sin(time / 1300)));
  });

  const follow = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    movedAt.current = performance.now();
    rawX.set(e.clientX - box.left);
    rawY.set(e.clientY - box.top);
  };

  return (
    <section ref={stage} onPointerMove={follow} onPointerDown={follow} className="relative flex h-[calc(100svh-6rem)] min-h-[36rem] items-center justify-center overflow-hidden bg-[#08080c] px-4 text-center">
      <div className="absolute inset-0">
        {c.items.map((item, i) => (
          <img key={i} {...image(`items.${i}.image`, item.image, D.items[i].image)} alt="" className={cn("absolute aspect-square w-[clamp(6rem,15vw,12rem)] rounded-3xl object-cover", SPOTS[i])} />
        ))}
      </div>
      <m.div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ background: darkness, opacity: lit ? 0 : 1 }} />

      <div className="pointer-events-none relative max-w-2xl [text-shadow:0_2px_20px_#000]">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#FCA5A5]"><E p="eyebrow" v={c.eyebrow} /></p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-[#fff] sm:text-6xl xl:text-7xl">
          <E p="title" v={c.title} /> <br /> <E p="title2" v={c.title2} /> <span className="text-[#F0453A]"><E p="highlight" v={c.highlight} /></span>
        </h1>
        <p className="mt-4 text-base text-[#d1d5db] sm:text-lg">{lit && !editing ? c.litText : <E p="hint" v={c.hint} />}{editing && <> · <E p="litText" v={c.litText} /></>}</p>
        <div className="pointer-events-auto mt-6 flex flex-wrap items-center justify-center gap-3 [text-shadow:none]">
          <HeroLink to={c.primaryLink} className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white hover:bg-brand-700">
            <E p="primaryLabel" v={c.primaryLabel} />
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </HeroLink>
          {(!reduce || editing) && (
            <button type="button" aria-pressed={lightsOn} onClick={() => setLightsOn((on) => !on)} className="inline-flex h-12 items-center gap-2 rounded-full border border-[#ffffff55] bg-[#00000066] px-6 font-semibold text-[#fff] hover:border-[#fff]">
              {lightsOn ? <LightbulbOff className="h-4 w-4" aria-hidden="true" /> : <Lightbulb className="h-4 w-4" aria-hidden="true" />}
              {lightsOn ? <E p="lightsOffLabel" v={c.lightsOffLabel} /> : <E p="lightsOnLabel" v={c.lightsOnLabel} />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default SpotlightHero;
