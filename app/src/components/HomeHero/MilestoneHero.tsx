import React, { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";
import { E, HeroLink, useFocusIndex, useHeroEdit, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.milestones;

const FAN = ["-rotate-6 translate-y-3", "z-10 scale-110", "rotate-6 translate-y-3"];

/** Version 8: slide through an employee's years and watch the gift change. */
export function MilestoneHero({ content: c = D }: { content?: HeroContent["milestones"] }) {
  const image = useHeroImage();
  const still = useHeroStill();
  const { editing } = useHeroEdit();
  const [touched, setTouched] = useState(false);
  const cycle = useAutoCycle(c.stops.length, 2800, 0, touched || editing);
  const { setActive, holdProps } = cycle;
  const focused = useFocusIndex("stops");
  const active = Math.min(focused ?? cycle.active, c.stops.length - 1);
  const milestone = c.stops[active];
  const last = c.stops.length - 1;
  const progress = (active / last) * 100;
  const pick = (index: number) => {
    setTouched(true);
    setActive(index);
  };

  return (
    <section className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-center overflow-hidden bg-white px-4 pb-20 pt-4 sm:px-8 sm:pb-24 sm:pt-8" {...holdProps}>
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid grid-cols-1 items-center gap-4 lg:gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl">
              <E p="title" v={c.title} /> <span className="text-brand-600"><E p="highlight" v={c.highlight} /></span>
            </h1>
            <div aria-live={touched ? "polite" : "off"} className="min-h-[8.5rem] sm:min-h-[14rem]">
              <AnimatePresence mode="wait">
                <m.div key={active} initial={still ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.3 }}>
                  <p className="mt-3 text-5xl font-bold tracking-tighter text-brand-600 sm:text-8xl"><E p={`stops.${active}.when`} v={milestone.when} /></p>
                  <p className="text-xl font-semibold text-gray-900"><E p={`stops.${active}.title`} v={milestone.title} /></p>
                  <p className="mt-1 hidden text-base text-gray-600 sm:block"><E p={`stops.${active}.text`} v={milestone.text} /></p>
                  <p className="mt-1 text-sm font-medium text-gray-900"><E p={`stops.${active}.names`} v={milestone.names} /></p>
                </m.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="relative flex h-36 items-center justify-center sm:h-72">
            <span aria-hidden="true" className="absolute h-full w-full rounded-full bg-brand-50 blur-2xl" />
            <AnimatePresence mode="popLayout">
              {milestone.images.map((item, i) => (
                <m.div key={`${active}-${i}`} className="relative -mx-2 w-[34%] max-w-[13rem]" initial={still ? false : { opacity: 0, x: 120 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -120 }} transition={{ duration: 0.45, delay: i * 0.07 }}>
                  <img {...image(`stops.${active}.images.${i}.image`, item.image, D.stops[0].images[i].image)} alt="" className={cn("aspect-[3/4] w-full rounded-2xl border-4 border-white object-cover shadow-2xl", FAN[i])} />
                </m.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* the timeline: a real range input for keyboard and touch, drawn over by the track */}
        <div className="relative mx-3 mt-8">
          <div className="relative h-2 rounded-full bg-brand-100">
            <m.div className="h-full rounded-full bg-brand-600" animate={{ width: `${progress}%` }} />
            <m.span className="absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-brand-600 bg-[#fff] shadow-lg" animate={{ left: `${progress}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={last}
            value={active}
            onChange={(e) => pick(Number(e.target.value))}
            aria-label="Milestone"
            aria-valuetext={milestone.when}
            className="peer absolute -inset-x-3 -top-4 h-10 w-[calc(100%+1.5rem)] cursor-grab opacity-0"
          />
          <span className="pointer-events-none absolute -inset-x-3 -top-4 h-10 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600" />
          <div className="relative mt-4 h-6">
            {c.stops.map((stop, i) => (
              <button key={i} type="button" onClick={() => pick(i)} className={cn("absolute -translate-x-1/2 whitespace-nowrap text-xs font-semibold sm:text-sm", i === active ? "text-brand-600" : "text-gray-500")} style={{ left: `${(i / last) * 100}%` }}>
                <E p={`stops.${i}.when`} v={stop.when} />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex justify-center sm:mt-6">
          <HeroLink to={c.primaryLink} className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
            <E p="primaryLabel" v={c.primaryLabel} />
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </HeroLink>
        </div>
      </div>
    </section>
  );
}

export default MilestoneHero;
