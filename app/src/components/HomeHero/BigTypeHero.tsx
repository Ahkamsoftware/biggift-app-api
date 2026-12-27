import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";

const SCENES = [
  { word: "Clients", image: "/lovable-uploads/corp.png" },
  { word: "Teams", image: "/images/journey/many-team-20th.webp" },
  { word: "Occasions", image: "/images/products/pen-set1.jpg" },
  { word: "Partners", image: "/images/products/briefcase1.jpg" },
];

/** The brand name: stacked on phones, one line on wide screens. Both text layers must match. */
const NAME = (
  <>
    <span className="block lg:inline">BIG</span>
    <span className="block lg:inline">GIFT</span>
  </>
);

/** Version 7: the brand name, giant, that is a window onto the photographs behind it. */
export function BigTypeHero() {
  const reduce = useReducedMotion();
  const { active, setActive, holdProps } = useAutoCycle(SCENES.length, 3000);

  // the picture inside the letters drifts with the pointer
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 18 });
  const y = useSpring(rawY, { stiffness: 60, damping: 18 });
  const position = useTransform(() => `${50 + x.get() * 40}% ${50 + y.get() * 40}%`);

  return (
    <section
      className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-center overflow-hidden bg-white px-2 pb-20 pt-6 text-center"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        rawX.set((e.clientX - box.left) / box.width - 0.5);
        rawY.set((e.clientY - box.top) / box.height - 0.5);
      }}
    >
      <m.p className="text-xs font-semibold uppercase tracking-[0.5em] text-gray-900 sm:text-base" initial={{ opacity: 0, letterSpacing: "1em" }} animate={{ opacity: 1, letterSpacing: "0.5em" }} transition={{ duration: 1.2 }}>
        The joy of
      </m.p>

      <h1 aria-label="The joy of BIGGIFT" className="relative mx-auto w-full select-none font-bold leading-none tracking-tighter">
        <span aria-hidden="true" className="relative block text-[min(42vw,31vh)] leading-[0.86] lg:text-[min(24vw,55vh)] lg:leading-none">
          {/* solid brand red underneath, so the word reads before any photo loads */}
          <span className="block text-brand-600">{NAME}</span>
          <AnimatePresence initial={false}>
            <m.span
              key={SCENES[active].image}
              className="absolute inset-0 bg-clip-text text-transparent"
              style={{ backgroundImage: `url(${SCENES[active].image})`, backgroundSize: "cover", backgroundPosition: position, WebkitBackgroundClip: "text" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
            >
              {NAME}
            </m.span>
          </AnimatePresence>
        </span>
      </h1>

      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2" {...holdProps}>
        <span className="mr-1 text-base text-gray-600 sm:text-lg">made for your</span>
        {SCENES.map((scene, i) => (
          <button key={scene.word} type="button" aria-pressed={i === active} onClick={() => setActive(i)} onPointerEnter={() => setActive(i)} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors", i === active ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 text-gray-700")}>
            {scene.word}
          </button>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/catalogue" className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
          Explore Catalogue
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
        <Link to="/brand-store#brand-store-form" className="inline-flex h-12 items-center rounded-full border border-gray-200 px-7 font-semibold text-gray-900 hover:border-brand-600 hover:text-brand-600">
          Request Brand Store
        </Link>
      </div>
    </section>
  );
}

export default BigTypeHero;
