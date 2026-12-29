import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useInView } from "motion/react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";
import { testimonials } from "./data";
import { Heading, Pager, Stars } from "./parts";

/**
 * How long a quote stays up: time for the words to appear and the eye to settle,
 * then an unhurried reading pace (about 170 words a minute).
 */
const readingTime = (text: string) => Math.max(5000, 2500 + text.trim().split(/\s+/).length * 350);

/** One large quote at a time; the client logos are the tabs. */
export default function Spotlight() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [shown, setShown] = useState(0);
  const ms = readingTime(testimonials[shown].feedback);
  const { active, setActive, running, holdProps } = useAutoCycle(testimonials.length, ms, 0, !inView);
  const current = testimonials[active];
  // the timer is set from the quote on screen
  if (shown !== active) setShown(active);
  const count = testimonials.length;
  const words = current.feedback.split(" ");
  const strip = useRef<HTMLDivElement>(null);

  // keep the active logo in the middle of the strip; scrolls the strip only, never the page
  useEffect(() => {
    const box = strip.current;
    const tab = box?.children[active] as HTMLElement | undefined;
    if (!box || !tab) return;
    box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.clientWidth) / 2, behavior: "smooth" });
  }, [active]);

  return (
    <section ref={ref} className="w-full overflow-hidden bg-white px-6 py-20 lg:px-20">
      <Heading />
      <div className="relative mx-auto max-w-5xl text-center" {...holdProps}>
        <span aria-hidden="true" className="pointer-events-none absolute -top-10 left-0 select-none font-serif text-[12rem] leading-none text-brand-100 md:text-[18rem]">
          &ldquo;
        </span>

        <div className="relative flex min-h-[20rem] items-center justify-center md:min-h-[16rem]">
          <AnimatePresence mode="wait">
            <m.figure key={active} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.3 }}>
              <blockquote className={cn("font-medium leading-snug text-gray-900 md:leading-snug", current.feedback.length > 220 ? "text-lg md:text-2xl" : "text-2xl md:text-4xl")}>
                {words.map((word, i) => (
                  <React.Fragment key={i}>
                    <m.span
                      className="inline-block"
                      initial={{ opacity: 0, y: 18, rotate: 4 }}
                      animate={{ opacity: 1, y: 0, rotate: 0 }}
                      transition={{ duration: 0.45, delay: Math.min(i * 0.025, 0.8) }}
                    >
                      {word}
                    </m.span>{" "}
                  </React.Fragment>
                ))}
              </blockquote>
              <figcaption className="mt-8 flex flex-col items-center gap-2">
                <Stars count={current.rating} />
                <span className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-600">
                  {current.company} · {current.location}
                </span>
              </figcaption>
            </m.figure>
          </AnimatePresence>
        </div>

        {/* the auto margins centre a short list and let a long one scroll */}
        <div ref={strip} className="relative mt-12 flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none] md:gap-4">
          {testimonials.map((t, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show ${t.company}'s testimonial`}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className="group flex w-24 shrink-0 flex-col items-center gap-4 first:ml-auto last:mr-auto md:w-40"
            >
              <span className="relative block h-1 w-full overflow-hidden rounded-full bg-gray-200">
                {i === active && (
                  <m.span
                    key={running ? "running" : "held"}
                    className="absolute inset-0 origin-left bg-brand-600"
                    initial={{ scaleX: running ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: running ? ms / 1000 : 0, ease: "linear" }}
                  />
                )}
              </span>
              <span className={cn("flex h-14 w-full max-w-[7rem] items-center justify-center rounded-xl bg-[#fff] p-2 transition-all duration-300", i === active ? "shadow-lg" : "opacity-50 grayscale group-hover:opacity-100 group-hover:grayscale-0")}>
                <img src={t.logo} alt="" className="h-full w-full object-contain" />
              </span>
            </button>
          ))}
        </div>
        <Pager className="mt-6" active={active} count={count} onPrevious={() => setActive((active - 1 + count) % count)} onNext={() => setActive((active + 1) % count)} />
      </div>
    </section>
  );
}
