import React from "react";
import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { ArrowRight, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { SpotlightCards } from "./SpotlightCards";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Tiles drop into the grid one after another. */
const tile = (i: number) => ({
  initial: { opacity: 0, y: 28, scale: 0.94 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring" as const, stiffness: 220, damping: 22, delay: 0.1 + i * 0.09 },
});

/** Circular lettering that turns slowly around a gift. */
function Seal({ text }: { text: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="relative h-28 w-28 shrink-0">
      <m.svg
        viewBox="0 0 120 120"
        className="h-full w-full"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
      >
        <defs>
          <path id="header-seal" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1 -92 0" />
        </defs>
        <text className="fill-brand-600 text-[11px] font-semibold uppercase">
          <textPath href="#header-seal" textLength="288" lengthAdjust="spacing">{text}</textPath>
        </text>
      </m.svg>
      <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30">
        <Gift className="h-6 w-6" />
      </span>
    </div>
  );
}

/** Version 3: bento mosaic of live tiles. */
export function MosaicHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const reduce = useReducedMotion();
  const latest = stories[0];

  return (
    <header className="px-3 sm:px-6">
      <div className="mx-auto grid max-w-7xl gap-3 sm:gap-4 lg:grid-cols-12">
        <m.div {...tile(0)} className="relative overflow-hidden rounded-3xl border border-brand-100 bg-brand-50 p-6 sm:p-10 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <p className="flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {!reduce && <span className="absolute inset-0 animate-ping rounded-full bg-brand-600 opacity-60" />}
                <span className="relative h-2 w-2 rounded-full bg-brand-600" />
              </span>
              {eyebrow}
            </p>
            <div className="hidden sm:block">
              <Seal text={"Think. Gift. Connect. • BIGGIFT •\u00a0"} />
            </div>
          </div>

          <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:-mt-4 sm:text-5xl">
            {["Small gifts.", "Big impressions."].map((text, i) => (
              <m.span
                key={text}
                className={cn("block", i === 1 && "text-brand-600")}
                initial={{ opacity: 0, x: -30, filter: "blur(8px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.3 + i * 0.2 }}
              >
                {text}
              </m.span>
            ))}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">{description}</p>
          <HeaderSearch {...props} className="mt-7 max-w-xl" />
        </m.div>

        <SpotlightCards
          className="grid-cols-2 lg:col-span-5"
          cards={topics.map((topic) => ({
            icon: topic.icon,
            title: topic.label,
            text: topic.blurb,
            onClick: () => {
              onSearchChange(topic.query);
              onSearchSubmit();
            },
          }))}
        />

        {latest && (
          <m.div {...tile(5)} className="lg:col-span-12">
            <Link to={latest.href} className="group flex items-center gap-3 rounded-full border border-gray-200 bg-white py-2.5 pl-3 pr-5 text-sm">
              <span className="shrink-0 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold uppercase text-white">Latest</span>
              <span className="truncate font-medium text-gray-900 group-hover:text-brand-600">{latest.title}</span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </m.div>
        )}
      </div>
    </header>
  );
}

export default MosaicHeader;
