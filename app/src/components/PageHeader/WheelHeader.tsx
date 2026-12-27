import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;
const TURN = { type: "spring", stiffness: 70, damping: 16 } as const;
/** The topics are repeated round the wheel so the arc is always full. */
const REPEATS = 3;
const DWELL_MS = 3200;

/** A tighter wheel on phones, so the neighbouring topics stay on screen. */
function useWheelRadius() {
  const read = () => (window.innerWidth >= 640 ? 440 : 250);
  const [radius, setRadius] = useState(read);
  useEffect(() => {
    const onResize = () => setRadius(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return radius;
}

/** Version 5: centred headline over a turning wheel of topics. */
export function WheelHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const reduce = useReducedMotion();
  const radius = useWheelRadius();
  // counts up without wrapping, so the wheel never spins backwards to start over
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || reduce) return;
    const timer = setTimeout(() => setStep((s) => s + 1), DWELL_MS);
    return () => clearTimeout(timer);
  }, [held, reduce, step]);

  const slots = topics.length * REPEATS;
  const angle = 360 / slots;
  const active = ((step % topics.length) + topics.length) % topics.length;
  const current = topics[active];
  const latest = stories[0];

  /** Bring a slot to the top by the shortest way round. */
  const turnTo = (slot: number) =>
    setStep((s) => {
      const delta = (((slot - s) % slots) + slots) % slots;
      return s + (delta > slots / 2 ? delta - slots : delta);
    });

  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-white to-brand-50">
      <div className="mx-auto max-w-3xl px-4 pt-10 text-center">
        <m.p
          className="inline-block rounded-full bg-brand-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          {eyebrow}
        </m.p>
        <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-gray-900 sm:text-5xl">
          <span className="sr-only">Every gift has a story.</span>
          {["Every", "gift", "has", "a", "story."].map((word, i) => (
            <React.Fragment key={word}>
              <m.span
                aria-hidden="true"
                className={cn("inline-block", i === 4 && "text-brand-600")}
                initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.15 + i * 0.12 }}
              >
                {word}
              </m.span>{" "}
            </React.Fragment>
          ))}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-gray-600">{description}</p>
        <HeaderSearch {...props} className="mx-auto mt-6 max-w-xl text-left" />
        {latest && (
          <Link to={latest.href} className="group mt-4 inline-flex max-w-full items-center gap-2 text-sm font-medium text-gray-900">
            <span className="shrink-0 font-semibold text-brand-600">New</span>
            <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div
        className="relative mt-4 h-64 overflow-hidden"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {/* the rims of the wheel */}
        {[0, 46].map((inset) => (
          <span
            key={inset}
            aria-hidden="true"
            className={cn("absolute left-1/2 rounded-full border border-brand-600/25", inset > 0 && "border-dashed")}
            style={{ width: (radius - inset) * 2, height: (radius - inset) * 2, top: 48 + inset, marginLeft: -(radius - inset) }}
          />
        ))}

        <m.div
          className="absolute left-1/2 h-0 w-0"
          style={{ top: 48 + radius }}
          initial={{ rotate: reduce ? 0 : -90 }}
          animate={{ rotate: -step * angle }}
          transition={TURN}
        >
          {Array.from({ length: slots }, (_, slot) => {
            const topic = topics[slot % topics.length];
            const Icon = topic.icon;
            const top = (((step % slots) + slots) % slots) === slot;
            return (
              <div key={slot} className="absolute" style={{ transform: `rotate(${slot * angle}deg) translateY(${-radius}px) rotate(${-slot * angle}deg)` }}>
                {/* counter-turn keeps every icon upright */}
                <m.div className="h-0 w-0" initial={false} animate={{ rotate: step * angle }} transition={TURN}>
                  <button
                    type="button"
                    onClick={() => turnTo(slot)}
                    aria-label={topic.label}
                    // only one set of the repeated topics is in the tab order
                    tabIndex={slot < topics.length ? 0 : -1}
                    aria-hidden={slot >= topics.length}
                    className={cn(
                      "absolute -left-8 -top-8 flex h-16 w-16 items-center justify-center rounded-full border shadow-lg shadow-black/10 transition-all duration-300",
                      top ? "scale-125 border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-brand-600 hover:scale-110",
                    )}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </button>
                </m.div>
              </div>
            );
          })}
        </m.div>

        <div className="absolute inset-x-0 top-28 flex justify-center px-4 text-center">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={current.label}
              className="w-64"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              <p className="text-xl font-semibold text-gray-900">{current.label}</p>
              <p className="mt-1 text-sm leading-snug text-gray-600">{current.blurb}</p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange(current.query);
                  onSearchSubmit();
                }}
                className="group mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600"
              >
                Read these ideas
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export default WheelHeader;
