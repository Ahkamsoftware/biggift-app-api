import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { m, useAnimationFrame, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight, Lightbulb, LightbulbOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** Gifts hidden around the headline; positions are percentages of the stage. */
const HIDDEN = [
  { src: "/images/products/pen-set1.jpg", at: "left-[4%] top-[7%] -rotate-6" },
  { src: "/images/products/bottle1.jpg", at: "left-[22%] top-[4%] rotate-3 max-lg:hidden" },
  { src: "/images/products/blazer1.jpg", at: "right-[5%] top-[8%] rotate-6" },
  { src: "/images/products/briefcase1.jpg", at: "left-[11%] top-[41%] rotate-3 max-lg:hidden" },
  { src: "/lovable-uploads/corp.png", at: "right-[9%] top-[43%] -rotate-3 max-lg:hidden" },
  { src: "/images/products/polo1.jpg", at: "left-[6%] bottom-[14%] rotate-6" },
  { src: "/images/products/notebook1.jpg", at: "right-[22%] bottom-[5%] -rotate-3 max-lg:hidden" },
  { src: "/images/products/jacket1.jpg", at: "right-[6%] bottom-[14%] -rotate-6" },
];

/** Version 9: a dark stage; the pointer is a spotlight that finds the gifts. */
export function SpotlightHero() {
  const reduce = useReducedMotion();
  const [lightsOn, setLightsOn] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const movedAt = useRef(-Infinity);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 120, damping: 22 });
  const y = useSpring(rawY, { stiffness: 120, damping: 22 });
  const darkness = useMotionTemplate`radial-gradient(circle min(34vmin, 17rem) at ${x}px ${y}px, rgb(8 8 12 / 0) 0%, rgb(8 8 12 / 0.1) 55%, rgb(8 8 12 / 0.95) 100%)`;
  const lit = lightsOn || !!reduce;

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
      <div aria-hidden="true" className="absolute inset-0">
        {HIDDEN.map((item) => (
          <img key={item.src} src={item.src} alt="" className={cn("absolute aspect-square w-[clamp(6rem,15vw,12rem)] rounded-3xl object-cover", item.at)} />
        ))}
      </div>
      <m.div aria-hidden="true" className="absolute inset-0 transition-opacity duration-700" style={{ background: darkness, opacity: lit ? 0 : 1 }} />

      <div className="pointer-events-none relative max-w-2xl [text-shadow:0_2px_20px_#000]">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#FCA5A5]">Corporate gifting</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-[#fff] sm:text-6xl xl:text-7xl">
          Find the gift <br /> they'll <span className="text-[#F0453A]">remember.</span>
        </h1>
        <p className="mt-4 text-base text-[#d1d5db] sm:text-lg">{lit ? "All of it, carrying your brand." : "Move the light around to discover."}</p>
        <div className="pointer-events-auto mt-6 flex flex-wrap items-center justify-center gap-3 [text-shadow:none]">
          <Link to="/catalogue" className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white hover:bg-brand-700">
            Explore Catalogue
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          {!reduce && (
            <button type="button" aria-pressed={lightsOn} onClick={() => setLightsOn((on) => !on)} className="inline-flex h-12 items-center gap-2 rounded-full border border-[#ffffff55] bg-[#00000066] px-6 font-semibold text-[#fff] hover:border-[#fff]">
              {lightsOn ? <LightbulbOff className="h-4 w-4" aria-hidden="true" /> : <Lightbulb className="h-4 w-4" aria-hidden="true" />}
              {lightsOn ? "Lights off" : "Lights on"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default SpotlightHero;
