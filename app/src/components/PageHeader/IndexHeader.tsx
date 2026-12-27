import React from "react";
import { Link } from "react-router-dom";
import { m } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Ticker } from "@/motion/Ticker";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;
const DWELL_MS = 3500;

const HEADLINE = ["Stories", "behind", "gifts", "that", "get"];
const MARKED = "remembered.";

/** Version 4: a magazine contents page — big type beside a numbered topic index. */
export function IndexHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const { active, setActive, running, holdProps } = useAutoCycle(topics.length, DWELL_MS);
  const latest = stories[0];

  return (
    <header className="relative overflow-hidden border-b border-gray-200 bg-white">
      {/* oversized outlined lettering drifting across the top */}
      <div aria-hidden="true" className="pointer-events-none select-none border-b border-gray-200">
        <Ticker speed={35} fadeWidth={120}>
          {["Corporate gifting", "Ideas", "Culture", "Relationships"].map((word) => (
            <li key={word} className="flex shrink-0 items-center gap-8 pr-8">
              <span
                className="whitespace-nowrap py-1 text-6xl font-bold uppercase leading-tight text-transparent sm:text-8xl"
                style={{ WebkitTextStroke: "1px rgb(218 37 28 / 0.45)" }}
              >
                {word}
              </span>
              <span className="h-4 w-4 rotate-45 bg-brand-600" />
            </li>
          ))}
        </Ticker>
      </div>

      <div className="container mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-12">
        <div className="flex flex-col justify-center">
          <m.p
            className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-brand-600"
            initial={{ opacity: 0, letterSpacing: "0.6em" }}
            animate={{ opacity: 1, letterSpacing: "0.3em" }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {eyebrow}
          </m.p>

          <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            <span className="sr-only">{[...HEADLINE, MARKED].join(" ")}</span>
            <span aria-hidden="true">
              {HEADLINE.map((word, i) => (
                <React.Fragment key={word}>
                  <m.span
                    className="inline-block"
                    initial={{ opacity: 0, y: 30, rotate: 6 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{ duration: 0.6, ease: EASE, delay: 0.15 + i * 0.09 }}
                  >
                    {word}
                  </m.span>{" "}
                </React.Fragment>
              ))}
              <span className="relative inline-block whitespace-nowrap px-2">
                {/* marker stroke sweeps in behind the key word */}
                <m.span
                  className="absolute inset-0 origin-left -rotate-1 rounded-md bg-brand-600"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.8 }}
                />
                <m.span
                  className="relative text-white"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 1.1 }}
                >
                  {MARKED}
                </m.span>
              </span>
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg">{description}</p>
          <HeaderSearch {...props} className="mt-7 max-w-xl" />

          {latest && (
            <Link to={latest.href} className="group mt-5 inline-flex max-w-xl items-center gap-2 text-sm font-medium text-gray-900">
              <span className="shrink-0 font-semibold text-brand-600">Just published</span>
              <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          )}
        </div>

        <ol className="self-center border-t border-gray-200" {...holdProps}>
          {topics.map((topic, i) => {
            const lit = i === active;
            const Icon = topic.icon;
            return (
              <m.li
                key={topic.label}
                className="relative border-b border-gray-200"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.35 + i * 0.1 }}
              >
                <button
                  type="button"
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => {
                    onSearchChange(topic.query);
                    onSearchSubmit();
                  }}
                  className="relative flex h-[5.5rem] w-full items-center gap-4 overflow-hidden px-3 text-left sm:px-4"
                >
                  <m.span
                    aria-hidden="true"
                    className="absolute inset-0 origin-left bg-brand-50"
                    initial={false}
                    animate={{ scaleX: lit ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                  />
                  <span className={cn("relative w-8 text-sm font-semibold tabular-nums transition-colors", lit ? "text-brand-600" : "text-gray-400")}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="relative min-w-0 flex-1">
                    <m.span className="block text-xl font-semibold text-gray-900 sm:text-2xl" initial={false} animate={{ y: lit ? 0 : 10 }}>
                      {topic.label}
                    </m.span>
                    <m.span className="block truncate text-sm text-gray-600" initial={false} animate={{ opacity: lit ? 1 : 0, y: lit ? 0 : 10 }}>
                      {topic.blurb}
                    </m.span>
                  </span>
                  <m.span
                    className={cn("relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors", lit ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 text-gray-400")}
                    initial={false}
                    animate={{ rotate: lit ? 0 : -12, scale: lit ? 1.08 : 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </m.span>
                </button>
                {/* time left before the index moves on */}
                {lit && running && (
                  <m.span
                    key={active}
                    aria-hidden="true"
                    className="absolute -bottom-px left-0 h-0.5 w-full origin-left bg-brand-600"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: DWELL_MS / 1000, ease: "linear" }}
                  />
                )}
              </m.li>
            );
          })}
        </ol>
      </div>
    </header>
  );
}

export default IndexHeader;
