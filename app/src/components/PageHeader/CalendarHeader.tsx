import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, CalendarHeart } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

/** One gifting moment per month. Movable festivals are named by month only, without dates. */
const MOMENTS = [
  { month: "January", title: "New Year & Republic Day", idea: "Start the year with desk gifts people use daily.", query: "new year" },
  { month: "February", title: "Annual kick-offs", idea: "Give the whole team one shared piece of the plan.", query: "team" },
  { month: "March", title: "Holi & Women's Day", idea: "Colourful hampers and thoughtful personal picks.", query: "women" },
  { month: "April", title: "New financial year", idea: "Thank clients as the new books open.", query: "client" },
  { month: "May", title: "Labour Day", idea: "Recognise the people who keep things moving.", query: "employee" },
  { month: "June", title: "World Environment Day", idea: "Reusable and responsible gift choices.", query: "sustainable" },
  { month: "July", title: "Mid-year recognition", idea: "Reward the first half before the second begins.", query: "reward" },
  { month: "August", title: "Independence Day", idea: "Tricolour touches for office celebrations.", query: "independence" },
  { month: "September", title: "Teachers' Day", idea: "Thank the mentors inside your company.", query: "mentor" },
  { month: "October", title: "Festive planning", idea: "Lock in Dussehra and Diwali orders early.", query: "festive" },
  { month: "November", title: "Diwali season", idea: "Hampers that feel personal at any scale.", query: "diwali" },
  { month: "December", title: "Christmas & year end", idea: "Close the year with a proper thank-you.", query: "year end" },
];

/** Version 8: the gifting year, opened on the current month. */
export function CalendarHeader(props: PageHeaderProps) {
  const { eyebrow, description, stories = [], onSearchChange, onSearchSubmit } = props;
  const [thisMonth] = useState(() => new Date().getMonth());
  const { active, setActive, holdProps } = useAutoCycle(MOMENTS.length, 3500, thisMonth);
  const moment = MOMENTS[active];
  const away = (active - thisMonth + 12) % 12;
  const when = away === 0 ? "This month" : away === 1 ? "Next month" : `In ${away} months`;
  const latest = stories[0];

  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10 lg:py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-600">
              <CalendarHeart className="h-4 w-4" aria-hidden="true" />
              {eyebrow}
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.15] tracking-tight text-gray-900 sm:text-5xl">
              {["Never miss a", "gifting moment."].map((text, i) => (
                <m.span
                  key={text}
                  className={cn("block", i === 1 && "text-brand-600")}
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.15 }}
                >
                  {text}
                </m.span>
              ))}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">{description}</p>
            <HeaderSearch {...props} className="mt-6 max-w-xl" />
            {latest && (
              <Link to={latest.href} className="group mt-4 flex max-w-xl items-center gap-2 text-sm font-medium text-gray-900">
                <span className="shrink-0 font-semibold text-brand-600">Latest</span>
                <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* the calendar leaf */}
          <div className="mx-auto w-full max-w-md" style={{ perspective: 1200 }} {...holdProps}>
            <div className="relative">
              <span aria-hidden="true" className="absolute inset-x-6 -bottom-3 h-10 rounded-3xl border border-gray-200 bg-white" />
              <div className="relative h-72 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xl shadow-black/10">
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={moment.month}
                    className="flex h-full flex-col"
                    style={{ originY: 0 }}
                    initial={{ rotateX: -80, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                  >
                    <div className="flex items-center justify-between bg-brand-600 px-6 py-4 text-white">
                      <p className="text-2xl font-bold uppercase tracking-wide">{moment.month}</p>
                      <p className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">{when}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-start justify-center px-6">
                      <p className="text-2xl font-semibold leading-snug text-gray-900">{moment.title}</p>
                      <p className="mt-2 text-sm leading-relaxed text-gray-600">{moment.idea}</p>
                      <button
                        type="button"
                        onClick={() => {
                          onSearchChange(moment.query);
                          onSearchSubmit();
                        }}
                        className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600"
                      >
                        Read ideas for {moment.month}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </button>
                    </div>
                  </m.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        <div role="group" aria-label="Choose a month" className="mt-10 grid grid-cols-6 gap-1.5 lg:grid-cols-12" {...holdProps}>
          {MOMENTS.map(({ month }, i) => {
            const lit = i === active;
            return (
              <m.button
                key={month}
                type="button"
                aria-pressed={lit}
                aria-label={month}
                onClick={() => setActive(i)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.04 }}
                className="relative overflow-hidden rounded-xl border border-gray-200 bg-white py-3 text-sm font-semibold"
              >
                <m.span aria-hidden="true" className="absolute inset-0 origin-bottom bg-brand-600" initial={false} animate={{ scaleY: lit ? 1 : 0 }} transition={{ duration: 0.35, ease: EASE }} />
                <span className={cn("relative", lit ? "text-white" : "text-gray-700")}>{month.slice(0, 3)}</span>
                {i === thisMonth && <span aria-hidden="true" className={cn("absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full", lit ? "bg-[#fff]" : "bg-brand-600")} />}
              </m.button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

export default CalendarHeader;
