import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Slow motes of light rising through the stage: [left %, size px, seconds, delay]. */
const MOTES = [
  [6, 4, 11, 0], [18, 3, 14, 3], [31, 5, 12, 6], [47, 3, 15, 1], [58, 4, 10, 4],
  [69, 6, 13, 2], [78, 3, 11, 7], [86, 5, 16, 0.5], [94, 4, 12, 5],
];

/** Version 6: charcoal stage; the reader finishes the sentence. */
export function ConciergeHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const reduce = useReducedMotion();
  const { active, setActive, holdProps } = useAutoCycle(topics.length, 3200);
  const current = topics[active];
  const Icon = current.icon;
  const latest = stories[0];

  const read = () => {
    onSearchChange(current.query);
    onSearchSubmit();
  };

  return (
    <header className="px-3 sm:px-6">
      {/* fixed hex colours: this stage is charcoal in both themes */}
      <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#111827] text-white dark:border dark:border-[#ffffff1a]">
        <m.div
          aria-hidden="true"
          className="absolute -right-32 -top-40 -z-10 h-[36rem] w-[36rem] rounded-full"
          style={{ background: "radial-gradient(circle, rgb(218 37 28 / 0.55), transparent 68%)" }}
          animate={reduce ? undefined : { scale: [1, 1.15, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        {!reduce &&
          MOTES.map(([left, size, seconds, delay]) => (
            <m.span
              key={left}
              aria-hidden="true"
              className="absolute bottom-0 -z-10 rounded-full bg-[#F2675F]"
              style={{ left: `${left}%`, width: size, height: size }}
              animate={{ y: [0, -420], opacity: [0, 0.8, 0] }}
              transition={{ duration: seconds, delay, repeat: Infinity, ease: "linear" }}
            />
          ))}

        {/* the current topic's icon, huge and faint, turning into place */}
        <div aria-hidden="true" className="absolute right-6 top-1/2 -z-10 hidden -translate-y-1/2 lg:block">
          <AnimatePresence mode="wait">
            <m.div
              key={current.label}
              initial={{ opacity: 0, rotate: -30, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 30, scale: 0.6 }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <Icon className="h-64 w-64 text-white/10" strokeWidth={0.8} />
            </m.div>
          </AnimatePresence>
        </div>

        <div className="px-5 py-10 sm:px-12 lg:py-12">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#F2675F]">
            <span className="h-2 w-2 rotate-45 bg-[#F2675F]" aria-hidden="true" />
            {eyebrow}
          </p>

          <div {...holdProps}>
            <h1 className="mt-6 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              <span className="sr-only">Show me gifting ideas to {current.intent}</span>
              <m.span aria-hidden="true" className="block text-white/70" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                Show me gifting ideas to
              </m.span>
              {/* fixed height so the page never jumps while phrases change */}
              <span aria-hidden="true" className="mt-1 block h-[2.6em] sm:h-[1.35em]">
                <AnimatePresence mode="wait">
                  <m.span
                    key={current.intent}
                    className="inline-block"
                    initial="out"
                    animate="in"
                    exit="gone"
                    variants={{ in: { transition: { staggerChildren: 0.025 } }, gone: { opacity: 0, y: -16, transition: { duration: 0.2 } } }}
                  >
                    {current.intent.split(" ").map((word, w) => (
                      <React.Fragment key={w}>
                        <span className="inline-block whitespace-nowrap">
                          {Array.from(word).map((ch, c) => (
                            <m.span
                              key={c}
                              className="inline-block font-bold"
                              variants={{ out: { opacity: 0, y: reduce ? 0 : "0.5em" }, in: { opacity: 1, y: 0 } }}
                            >
                              {ch}
                            </m.span>
                          ))}
                        </span>{" "}
                      </React.Fragment>
                    ))}
                  </m.span>
                </AnimatePresence>
              </span>
            </h1>

            <div role="group" aria-label="Choose what you are planning" className="mt-4 flex flex-wrap gap-2">
              {topics.map((topic, i) => (
                <button
                  key={topic.label}
                  type="button"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    i === active ? "border-brand-600 bg-brand-600 text-white" : "border-[#ffffff33] text-white/80 hover:border-[#ffffff99] hover:text-white",
                  )}
                >
                  <topic.icon className="h-4 w-4" aria-hidden="true" />
                  {topic.label}
                </button>
              ))}
              <m.button
                type="button"
                onClick={read}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-2 rounded-full bg-[#fff] px-5 py-2 text-sm font-semibold text-[#B51E17]"
              >
                Show ideas
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </m.button>
            </div>
          </div>

          <div className="mt-9 grid grid-cols-1 items-center gap-5 border-t border-[#ffffff1a] pt-7 lg:grid-cols-2">
            <p className="max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">{description}</p>
            <div className="min-w-0">
              <HeaderSearch {...props} className="border-transparent focus-within:ring-white/30" />
              {latest && (
                <Link to={latest.href} className="group mt-3 flex items-center gap-2 pl-5 text-sm text-white/90">
                  <span className="shrink-0 font-semibold text-[#F2675F]">Latest</span>
                  <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default ConciergeHeader;
