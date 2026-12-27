import React from "react";
import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight, FileText } from "lucide-react";
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";
import { hoverLiftProps } from "@/motion/tokens";
import { chapters, closing, intro, processSteps, sisterBrands } from "./data";
import { jumpTo, sceneNumber } from "./util";

const LOGO = "/images/big_gift_tm.svg";

/** Scene 00: a ribbon draws itself across the page and becomes the path. */
export function JourneyIntro() {
  const reduce = useReducedMotion();
  return (
    <header className="relative flex min-h-[calc(100svh-5rem)] flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full text-brand-600/80"
        viewBox="0 0 1200 600"
        preserveAspectRatio="none"
        fill="none"
      >
        <m.path
          d="M-20 470 C 180 330, 340 560, 560 420 S 900 170, 1060 260 S 1180 360, 1240 300"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
        {/* floating sparkles along the ribbon path */}
        {!reduce && [
          [180, 400, 1.8], [400, 480, 2.4], [600, 380, 1.5], [800, 240, 2.1], [1000, 280, 1.9],
        ].map(([cx, cy, dur], i) => (
          <circle key={i} cx={cx} cy={cy} r={3} fill="currentColor" opacity={0}>
            <animate attributeName="opacity" values="0;0.5;0" dur={`${dur}s`} begin={`${1.5 + i * 0.4}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${cy};${cy - 20};${cy}`} dur={`${dur}s`} begin={`${1.5 + i * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>

      <div className="relative max-w-3xl">
        <Reveal hero>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">{intro.kicker}</p>
        </Reveal>
        <FlipText as="h1" onMount startDelay={0.4} className="mt-4 text-5xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl md:text-7xl">
          {intro.title}
        </FlipText>
        <Reveal hero delay={500}>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-xl text-foreground/80 md:text-2xl">{intro.subtitle}</p>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">{intro.body}</p>
        </Reveal>
        {/* the wordmark arrives only after the story has been set up */}
        <m.img
          src={LOGO}
          alt="BIGGIFT"
          width={72}
          height={59}
          className="mx-auto mt-10 h-14 w-auto"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.9 }}
        />
        <Reveal hero delay={900}>
          <div className="mt-10 flex flex-col items-center gap-4">
            <a
              href={`#${chapters[0].id}`}
              onClick={(e) => {
                e.preventDefault();
                jumpTo(chapters[0].id);
              }}
              className="group inline-flex flex-col items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              Scroll to begin
              <ArrowDown size={18} aria-hidden className="motion-safe:animate-bounce text-brand-600" />
            </a>
            <a
              href="#full-story"
              onClick={(e) => {
                e.preventDefault();
                jumpTo("full-story");
              }}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <FileText size={12} aria-hidden /> Prefer to read? The full story as text
            </a>
          </div>
        </Reveal>
      </div>
    </header>
  );
}

/** Scene 10 extra: the eight stages as a list (the real content; the drawing only echoes it). */
export function ProcessSteps() {
  return (
    <ol className="mt-8 grid max-w-xl gap-2 sm:grid-cols-2" aria-label="How an order comes together">
      {processSteps.map((s, i) => (
        <li key={s} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-600/10 text-xs font-semibold tabular-nums text-brand-600">
            {i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}

/** Scene 12 extra: the two sister brands, clearly told apart. */
export function SisterBrands() {
  const [soul, little] = sisterBrands;
  return (
    <div className="mt-8 grid max-w-xl gap-4 sm:grid-cols-2">
      <article className="rounded-2xl border border-green-200 bg-green-50 p-5 dark:border-green-900/60 dark:bg-green-950/30">
        <h3 className="sr-only">{soul.name}</h3>
        <img src={soul.logo.onLight} alt={`${soul.name}: ${soul.tagline}`} width={323} height={214} loading="lazy" className="h-20 w-auto dark:hidden" />
        <img src={soul.logo.onDark} alt={`${soul.name}: ${soul.tagline}`} width={323} height={214} loading="lazy" className="hidden h-20 w-auto dark:block" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-green-700/80 dark:text-green-400/80">{soul.positioning}</p>
        <p className="mt-2 text-sm leading-relaxed text-green-900/80 dark:text-green-100/80">{soul.body}</p>
      </article>
      <article className="rounded-2xl border border-[#C9A227]/50 bg-[#1c1c20] p-5 text-white">
        <h3 className="sr-only">{little.name}</h3>
        <img src={little.logo.onDark} alt={`${little.name}: ${little.tagline}`} width={91} height={60} loading="lazy" className="h-20 w-auto" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-white/60">{little.positioning}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/80">{little.body}</p>
      </article>
    </div>
  );
}

/** Closing card: brand, tagline and the two real destinations. */
export function JourneyClosing() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="journey-close" className="relative overflow-hidden bg-neutral-950 px-4 py-24 text-center text-white md:py-32">
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full text-brand-600" viewBox="0 0 1200 100" preserveAspectRatio="none" fill="none">
        <m.path
          d="M-10 60 C 300 60, 480 60, 560 40 C 640 20, 620 0, 598 12 C 576 24, 600 60, 660 60 C 800 60, 1000 60, 1210 60"
          stroke="currentColor"
          strokeWidth={3}
          vectorEffect="non-scaling-stroke"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* closing sparkles */}
        {!reduce && [
          [200, 50, 2.0], [500, 30, 2.5], [700, 55, 1.8], [900, 40, 2.2], [1100, 60, 1.6],
        ].map(([cx, cy, dur], i) => (
          <circle key={i} cx={cx} cy={cy} r={2.5} fill="currentColor" opacity={0}>
            <animate attributeName="opacity" values="0;0.6;0" dur={`${dur}s`} begin={`${i * 0.5}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${cy};${cy - 15};${cy}`} dur={`${dur}s`} begin={`${i * 0.5}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <Reveal className="relative mx-auto max-w-3xl">
        <img src={LOGO} alt="BIGGIFT" width={72} height={59} loading="lazy" className="mx-auto h-16 w-auto" />
        <h2 id="journey-close" className="mt-8 text-balance text-4xl font-bold leading-tight tracking-tight md:text-6xl">
          {closing.title}
        </h2>
        <p className="mt-5 text-xl font-semibold text-brand-600 md:text-2xl">{closing.tagline}</p>
        <p className="mx-auto mt-6 max-w-xl text-lg text-white/70">
          BIGGIFT is built around the people, effort and relationships that make giving meaningful.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {closing.ctas.map((c, i) => (
            <m.div key={c.to} {...hoverLiftProps}>
              <Link
                to={c.to}
                className={
                  i === 0
                    ? "inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white shadow-lg shadow-brand-600/30 transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    : "inline-flex h-12 items-center gap-2 rounded-full border border-white/30 px-7 font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                }
              >
                {c.label} <ArrowRight size={18} aria-hidden />
              </Link>
            </m.div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/** The whole story as plain text: nothing here depends on animation. */
export function FullStoryTranscript() {
  return (
    <section id="full-story" aria-labelledby="full-story-title" className="scroll-mt-20 border-t border-border bg-background px-4 py-16 md:py-20">
      <div className="mx-auto max-w-3xl">
        <h2 id="full-story-title" tabIndex={-1} data-chapter-heading className="text-2xl font-bold tracking-tight text-foreground outline-none md:text-3xl">
          The full story, as text
        </h2>
        <p className="mt-2 text-muted-foreground">Every chapter of the journey, with a little more detail, in one place.</p>
        <details className="group mt-6 rounded-2xl border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 [&::-webkit-details-marker]:hidden">
            Read the complete story
            <ArrowDown size={18} aria-hidden className="shrink-0 text-brand-600 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-10 px-5 pb-8 pt-2 text-foreground/85">
            <article>
              <h3 className="text-xl font-bold text-foreground">{intro.title}</h3>
              <p className="mt-2 leading-relaxed">{intro.subtitle} {intro.body}</p>
            </article>
            {chapters.map((c, i) => (
              <article key={c.id}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">
                  {sceneNumber(i)} · {c.era}
                </p>
                <h3 className="mt-1 text-xl font-bold text-foreground">{c.title}</h3>
                <div className="mt-2 space-y-3 leading-relaxed">
                  {[...c.body, ...(c.more ?? [])].map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                  {c.id === "process" && (
                    <ol className="list-decimal space-y-1 pl-6">
                      {processSteps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                  )}
                  {c.id === "beyond" &&
                    sisterBrands.map((b) => (
                      <p key={b.name}>
                        <strong>{b.name}</strong> ({b.positioning}
                        , “{b.tagline}”): {b.body}
                      </p>
                    ))}
                  {c.quote && (
                    <blockquote className="border-l-4 border-brand-600 pl-4 italic">
                      “{c.quote.text}”{c.quote.translation ? ` (“${c.quote.translation}”)` : ""} — {c.quote.by}
                    </blockquote>
                  )}
                </div>
              </article>
            ))}
            <article>
              <h3 className="text-xl font-bold text-foreground">{closing.title}</h3>
              <p className="mt-2">BIGGIFT. {closing.tagline}</p>
            </article>
          </div>
        </details>
      </div>
    </section>
  );
}
