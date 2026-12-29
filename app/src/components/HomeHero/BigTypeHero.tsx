import React from "react";
import { AnimatePresence, m, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";
import { E, HeroLink, heroBackground, useFocusIndex, useHeroEdit, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.type;

/** Version 7: the brand name, giant, as a window onto the photographs behind it. */
export function BigTypeHero({ content: c = D }: { content?: HeroContent["type"] }) {
  const { editing } = useHeroEdit();
  const still = useHeroStill();
  const cycle = useAutoCycle(c.scenes.length, 3000, 0, editing);
  const focused = useFocusIndex("scenes");
  const active = Math.min(focused ?? cycle.active, c.scenes.length - 1);
  const scene = c.scenes[active];

  // the picture inside the letters drifts with the pointer
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 18 });
  const y = useSpring(rawY, { stiffness: 60, damping: 18 });
  const position = useTransform(() => `${50 + x.get() * 40}% ${50 + y.get() * 40}%`);

  // the size follows the number of letters, so any word fills the width
  const size = {
    "--phone": `min(${168 / Math.max(c.word1.length, c.word2.length, 4)}vw, 31vh)`,
    "--wide": `min(${168 / Math.max(c.word1.length + c.word2.length, 4)}vw, 55vh)`,
  } as React.CSSProperties;
  // stacked on phones, one line on wide screens; both text layers must match
  const name = (editable: boolean) => (
    <>
      <span className="block lg:inline">{editable ? <E p="word1" v={c.word1} /> : c.word1}</span>
      <span className="block lg:inline">{editable ? <E p="word2" v={c.word2} /> : c.word2}</span>
    </>
  );

  return (
    <section
      className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-center overflow-hidden bg-white px-2 pb-20 pt-6 text-center"
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        rawX.set((e.clientX - box.left) / box.width - 0.5);
        rawY.set((e.clientY - box.top) / box.height - 0.5);
      }}
    >
      <m.p className="text-xs font-semibold uppercase tracking-[0.5em] text-gray-900 sm:text-base" initial={still ? false : { opacity: 0, letterSpacing: "1em" }} animate={{ opacity: 1, letterSpacing: "0.5em" }} transition={{ duration: 1.2 }}>
        <E p="kicker" v={c.kicker} />
      </m.p>

      <h1 aria-label={`${c.kicker} ${c.word1}${c.word2}`} className="relative mx-auto w-full select-none font-bold leading-none tracking-tighter">
        <span aria-hidden="true" style={size} className="relative block text-[length:var(--phone)] leading-[0.86] lg:text-[length:var(--wide)] lg:leading-none">
          {/* solid brand red underneath, so the word reads before any photo loads */}
          <span className="block text-brand-600">{name(true)}</span>
          <AnimatePresence initial={false}>
            <m.span
              key={`${active}-${scene.image}`}
              className="pointer-events-none absolute inset-0 bg-clip-text text-transparent"
              style={{ backgroundImage: heroBackground(scene.image, D.scenes[active % D.scenes.length].image), backgroundSize: "cover", backgroundPosition: position, WebkitBackgroundClip: "text" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
            >
              {name(false)}
            </m.span>
          </AnimatePresence>
        </span>
      </h1>

      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2" {...cycle.holdProps}>
        <span className="mr-1 text-base text-gray-600 sm:text-lg"><E p="madeFor" v={c.madeFor} /></span>
        {c.scenes.map((item, i) => (
          <button key={i} type="button" aria-pressed={i === active} onClick={() => cycle.setActive(i)} onPointerEnter={() => cycle.setActive(i)} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors", i === active ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 text-gray-700")}>
            <E p={`scenes.${i}.word`} v={item.word} />
          </button>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <HeroLink to={c.primaryLink} className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
          <E p="primaryLabel" v={c.primaryLabel} />
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </HeroLink>
        {(c.secondaryLabel || editing) && (
          <HeroLink to={c.secondaryLink} className="inline-flex h-12 items-center rounded-full border border-gray-200 px-7 font-semibold text-gray-900 hover:border-brand-600 hover:text-brand-600">
            <E p="secondaryLabel" v={c.secondaryLabel} />
          </HeroLink>
        )}
      </div>
    </section>
  );
}

export default BigTypeHero;
