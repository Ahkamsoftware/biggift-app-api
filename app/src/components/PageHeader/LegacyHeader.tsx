import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { brandConfig } from "@/config/brandConfig";
import { useAutoCycle } from "./useAutoCycle";

const EASE = [0.22, 1, 0.36, 1] as const;
const DWELL_MS = 4000;

/** Dates and events as told on the Our Story page. */
const MILESTONES = [
  { when: "Early 2000s", title: "A table, not an office", text: "Weekend stalls with a few stationery products.", photo: "first-table-raj-stall", alt: "The founders behind their first stationery stall" },
  { when: "2004", title: "A business finds its home", text: "Multi Marketing begins in a garage on 4 April.", photo: "garage-house", alt: "The house whose garage became the first office" },
  { when: "2005–06", title: "Being seen", text: "Exhibitions put the business in front of new people.", photo: "visibility-expo-crowd", alt: "Visitors crowding the exhibition stall" },
  { when: "2007", title: "A new name", text: "BIGGIFT: a bigger belief in what gifting can do.", photo: "new-name-biggift-stall", alt: "An award being received at a BIGGIFT exhibition stall" },
  { when: "20 years on", title: "A journey of “we”", text: "A team that carries the same promise.", photo: "many-team-20th", alt: "The team celebrating twenty years" },
];

/** Version 9 (About Us): the company's own history, told in photographs. */
export function LegacyHeader() {
  const reduce = useReducedMotion();
  const { active, setActive, running, holdProps } = useAutoCycle(MILESTONES.length, DWELL_MS);
  const current = MILESTONES[active];

  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-white">
      <div className="container mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-12">
        <div>
          <m.p
            className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-brand-600"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <span className="h-0.5 w-10 bg-brand-600" aria-hidden="true" />
            About BIGGIFT
          </m.p>
          <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            {["A journey", "of giving."].map((text, i) => (
              <span key={text} className="block overflow-hidden pb-2">
                <m.span
                  className={cn("block", i === 1 && "text-brand-600")}
                  initial={{ y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.8, ease: EASE, delay: 0.1 + i * 0.14 }}
                >
                  {text}
                </m.span>
              </span>
            ))}
          </h1>
          <m.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.45 }}>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg">
              Transforming corporate relationships through thoughtful, high-quality branded merchandise that creates lasting
              impressions and builds meaningful connections.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link to="/our-journey" className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-700">
                Read our story
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              {brandConfig.certifications.map((certification) => (
                <span key={certification} className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <BadgeCheck className="h-5 w-5 text-brand-600" aria-hidden="true" />
                  {certification}
                </span>
              ))}
            </div>
          </m.div>
        </div>

        <div {...holdProps}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-gray-200 shadow-2xl shadow-black/15">
            {/* all photos stay mounted, so each cross-fade starts with the next one loaded */}
            {MILESTONES.map((milestone, i) => (
              <m.img
                key={milestone.photo}
                src={`/images/journey/${milestone.photo}.webp`}
                alt={i === active ? milestone.alt : ""}
                aria-hidden={i !== active}
                className="absolute inset-0 h-full w-full object-cover"
                initial={false}
                animate={{ opacity: i === active ? 1 : 0, scale: i === active && !reduce ? 1.08 : 1 }}
                transition={{ opacity: { duration: 0.7 }, scale: { duration: DWELL_MS / 1000 + 1, ease: "linear" } }}
              />
            ))}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-5 pt-16 text-white sm:p-6 sm:pt-20">
              <AnimatePresence mode="wait" initial={false}>
                <m.div key={current.when} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                  <p className="text-2xl font-bold leading-none sm:text-4xl">{current.when}</p>
                  <p className="mt-2 font-semibold">{current.title}</p>
                  <p className="text-sm text-white/85">{current.text}</p>
                </m.div>
              </AnimatePresence>
            </div>
          </div>

          <div role="group" aria-label="Milestones" className="mt-4 grid grid-cols-5 gap-2">
            {MILESTONES.map((milestone, i) => (
              <button key={milestone.when} type="button" aria-pressed={i === active} onClick={() => setActive(i)} className="text-left">
                <span className="block h-1 overflow-hidden rounded-full bg-brand-600/15">
                  <m.span
                    key={i === active && running ? "running" : "still"}
                    className="block h-full origin-left bg-brand-600"
                    initial={{ scaleX: i < active ? 1 : i === active && running ? 0 : i === active ? 1 : 0 }}
                    animate={{ scaleX: i <= active ? 1 : 0 }}
                    transition={{ duration: i === active && running ? DWELL_MS / 1000 : 0.3, ease: "linear" }}
                  />
                </span>
                <span className={cn("mt-2 block text-[11px] font-semibold leading-tight sm:text-sm", i === active ? "text-brand-600" : "text-gray-500")}>
                  {milestone.when}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

export default LegacyHeader;
