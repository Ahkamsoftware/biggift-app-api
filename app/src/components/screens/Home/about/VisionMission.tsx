import React from "react";
import { m, useReducedMotion } from "motion/react";
import { Eye, Target } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";
import { MISSION, VISION } from "./content";

/** Rings rising like a sunrise on the horizon. */
function Horizon({ lit }: { lit: boolean }) {
  return (
    <div aria-hidden="true" className="absolute -bottom-40 -right-24 h-80 w-80">
      {[1, 1.45, 1.9, 2.35].map((size, i) => (
        <m.span
          key={size}
          className="absolute inset-0 rounded-full border border-brand-400/40"
          animate={{ scale: lit ? size : size * 0.8, opacity: lit ? 1 : 0.35 }}
          transition={{ duration: 0.9, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
      <m.span
        className="absolute inset-10 rounded-full bg-gradient-to-t from-brand-700 to-brand-400"
        animate={{ y: lit ? -48 : 20 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/** A target with a marker circling it. */
function Bullseye({ lit }: { lit: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="absolute -bottom-20 -right-20 h-72 w-72">
      {[0, 36, 72, 108].map((inset, i) => (
        <m.span
          key={inset}
          className="absolute rounded-full border-2 border-white/30"
          style={{ inset }}
          animate={lit && !reduce ? { scale: [1, 1.07, 1] } : { scale: 1 }}
          transition={{ duration: 1.8, delay: (3 - i) * 0.18, repeat: lit ? Infinity : 0 }}
        />
      ))}
      <m.span
        className="absolute inset-9"
        animate={lit && !reduce ? { rotate: 360 } : { rotate: 0 }}
        transition={lit ? { duration: 6, repeat: Infinity, ease: "linear" } : { duration: 0.6 }}
      >
        <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-[#fff]" />
      </m.span>
    </div>
  );
}

const PANELS = [
  { word: "Vision", text: VISION, icon: Eye, art: Horizon, surface: "bg-[#161618]" },
  { word: "Mission", text: MISSION, icon: Target, art: Bullseye, surface: "bg-brand-600" },
];

/** Two tall panels that take turns widening. */
export default function VisionMission() {
  const { active, setActive, holdProps } = useAutoCycle(PANELS.length, 4500);
  return (
    <section className="w-full bg-gray-50 px-6 py-20 lg:px-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row" {...holdProps}>
        {PANELS.map(({ word, text, icon: Icon, art: Art, surface }, i) => {
          const lit = i === active;
          return (
            <article
              key={word}
              onPointerEnter={() => setActive(i)}
              className={cn(
                "relative flex basis-0 flex-col gap-10 overflow-hidden rounded-[2rem] p-8 pb-48 text-white transition-[flex-grow] duration-700 ease-out-soft md:p-10 md:pb-48",
                surface,
                lit ? "md:grow-[1.6]" : "md:grow",
              )}
            >
              <Art lit={lit} />
              <div className="relative flex items-center justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold tracking-[0.3em] text-white/60">0{i + 1}</span>
              </div>
              <div className="relative">
                <h3 className="text-4xl font-bold tracking-tight md:text-5xl">Our {word}</h3>
                <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 md:text-lg">{text}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
