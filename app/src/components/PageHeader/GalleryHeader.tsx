import React from "react";
import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Ticker } from "@/motion/Ticker";
import { HeaderSearch } from "./HeaderSearch";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

const photo = (name: string) => `/images/products/${name}.jpg`;
/** Four columns; only photos without another company's lettering on them. */
const COLUMNS = [
  { names: ["notebook1", "briefcase1", "polo1"], seconds: 26, up: true, from: "left-4" },
  { names: ["pen-set1", "bottle1", "blazer1"], seconds: 32, up: false, from: "left-[11.5rem]" },
  { names: ["shirt1", "welcome-kit-thumb1", "uniform1"], seconds: 30, up: true, from: "right-[11.5rem]" },
  { names: ["bottle1", "polo1", "notebook1"], seconds: 24, up: false, from: "right-4" },
];

function Column({ names, seconds, up, className }: { names: string[]; seconds: number; up: boolean; className: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={cn("absolute inset-y-0 hidden w-40 overflow-hidden xl:block", className)}>
      {/* two copies, moved by exactly one copy, makes the loop seamless */}
      <m.div animate={reduce ? undefined : { y: up ? ["0%", "-50%"] : ["-50%", "0%"] }} transition={{ duration: seconds, repeat: Infinity, ease: "linear" }}>
        {[...names, ...names].map((name, i) => (
          <div key={i} className="pb-4">
            <img src={photo(name)} alt="" className="h-44 w-40 rounded-2xl border border-gray-200 object-cover shadow-md shadow-black/5" />
          </div>
        ))}
      </m.div>
    </div>
  );
}

/** Version 7: product photography flowing around a calm centre. */
export function GalleryHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const latest = stories[0];

  return (
    <header className="relative overflow-hidden bg-brand-50">
      {COLUMNS.map((column) => (
        <Column key={column.from} {...column} className={column.from} />
      ))}
      {/* soften where the columns enter and leave */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-brand-50 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-brand-50 to-transparent" />

      <div className="relative mx-auto flex min-h-[32rem] max-w-2xl flex-col items-center justify-center px-4 py-12 text-center">
        <m.p
          className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          {eyebrow}
        </m.p>
        <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-6xl">
          {["Thoughtful gifts,", "lasting bonds."].map((text, i) => (
            <span key={text} className="block overflow-hidden pb-2">
              <m.span
                className={cn("block", i === 1 && "text-brand-600")}
                initial={{ y: "110%", rotate: 4 }}
                animate={{ y: "0%", rotate: 0 }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.15 }}
              >
                {text}
              </m.span>
            </span>
          ))}
        </h1>
        <m.div
          className="w-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.5 }}
        >
          <p className="mx-auto mt-2 max-w-lg text-base leading-relaxed text-gray-600">{description}</p>
          <HeaderSearch {...props} className="mx-auto mt-7 max-w-lg text-left" />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {topics.map(({ label, query }) => (
              <m.button
                key={label}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  onSearchChange(query);
                  onSearchSubmit();
                }}
                className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:border-brand-600 hover:text-brand-600"
              >
                {label}
              </m.button>
            ))}
          </div>
          {latest && (
            <Link to={latest.href} className="group mt-5 inline-flex max-w-full items-center gap-2 text-sm font-medium text-gray-900">
              <span className="shrink-0 font-semibold text-brand-600">New</span>
              <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            </Link>
          )}
        </m.div>
      </div>

      {/* below xl the columns become one sideways strip */}
      <div aria-hidden="true" className="relative pb-8 xl:hidden">
        <Ticker speed={30}>
          {COLUMNS.slice(0, 3).flatMap((c) => c.names).map((name) => (
            <li key={name} className="shrink-0 pr-3">
              <img src={photo(name)} alt="" className="h-28 w-28 rounded-2xl border border-gray-200 object-cover" />
            </li>
          ))}
        </Ticker>
      </div>
    </header>
  );
}

export default GalleryHeader;
