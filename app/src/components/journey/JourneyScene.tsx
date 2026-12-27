import React, { useLayoutEffect, useRef, useState } from "react";
import { m, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";
import type { Chapter, VisualKey } from "./data";
import { VisualFrame, type P } from "./kit";
import { sceneNumber } from "./util";
import { FirstOrder, FirstTable, Garage, Many, MissingS, NewCity, NewName } from "./visuals/early-v2";
import { Beyond, Difficult, Process, Reach, Sunrise, Visibility, We } from "./visuals/later-v2";

const MIXED_CHAPTERS = new Set<VisualKey>(["first-table", "garage", "new-name", "many", "visibility", "we", "sunrise"]);

const VISUALS: Record<VisualKey, React.ComponentType<{ p: P }>> = {
  "new-city": NewCity,
  "first-table": FirstTable,
  "first-order": FirstOrder,
  garage: Garage,
  "missing-s": MissingS,
  many: Many,
  "new-name": NewName,
  visibility: Visibility,
  difficult: Difficult,
  process: Process,
  we: We,
  beyond: Beyond,
  reach: Reach,
  sunrise: Sunrise,
};

/** Scroll length given to each text step while a scene is pinned (desktop). */
const STEP_VH = 38;
/** Where pinned-scene progress starts: section top at 40% of the viewport. */
const ENTER = 0.4;

/**
 * Unpinned layout (phones, reduced motion): progress follows the
 * illustration itself, finishing as it reaches the upper half of the screen.
 * Reduced motion: the finished drawing.
 */
function FreeVisual({ chapter }: { chapter: Chapter }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.45"] });
  const done = useMotionValue(1);
  const Visual = VISUALS[chapter.visual];
  return (
    <div ref={ref} className="mx-auto w-full max-w-xl">
      <VisualFrame label={chapter.visualLabel} mixed={MIXED_CHAPTERS.has(chapter.visual)}>
        <Visual p={reduce ? done : scrollYProgress} />
      </VisualFrame>
    </div>
  );
}

/** One block of copy that fades and rises in while progress moves a → b. */
function Step({ p, at, children }: { p: MotionValue<number>; at: [number, number]; children: React.ReactNode }) {
  const opacity = useTransform(p, at, [0, 1], { clamp: true });
  const y = useTransform(p, at, [28, 0], { clamp: true });
  return <m.div style={{ opacity, y }}>{children}</m.div>;
}

/** Copy blocks of a chapter, in reading order. The header is always first. */
function useBlocks(chapter: Chapter, index: number, titleId: string, extra?: React.ReactNode) {
  const header = (
    <div>
      {chapter.id === "garage" && (
        <p aria-hidden className="mb-2 text-5xl font-bold tracking-tight text-brand-600 sm:text-7xl xl:text-8xl">
          04.04.2004
        </p>
      )}
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">
        <span className="tabular-nums">{sceneNumber(index)}</span>
        <span aria-hidden> · </span>
        <span className="sr-only">, </span>
        {chapter.era}
      </p>
      <h2
        id={titleId}
        tabIndex={-1}
        data-chapter-heading
        className="mt-3 text-balance text-3xl font-bold leading-[1.1] tracking-tight text-foreground outline-none md:text-5xl"
      >
        {chapter.title}
      </h2>
    </div>
  );

  const steps: React.ReactNode[] = chapter.body.map((t) =>
    t.startsWith("“") ? (
      <p key={t} className="mt-5 max-w-xl font-serif text-2xl italic leading-snug text-foreground">
        {t}
      </p>
    ) : (
      <p key={t} className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        {t}
      </p>
    ),
  );
  if (chapter.facts)
    steps.push(
      <ul key="facts" className="mt-6 flex flex-wrap gap-2" aria-label="Key facts">
        {chapter.facts.map((f) => (
          <li key={f} className="rounded-full border border-border bg-card px-3 py-1 text-sm text-foreground/80">
            {f}
          </li>
        ))}
      </ul>,
    );
  if (chapter.quote)
    steps.push(
      <figure key="quote" className="mt-8 max-w-xl border-l-4 border-brand-600 pl-5">
        <blockquote className="font-serif text-2xl italic leading-snug text-foreground md:text-3xl">
          <p>“{chapter.quote.text}”</p>
          {chapter.quote.translation && (
            <p className="mt-2 text-lg not-italic text-muted-foreground">“{chapter.quote.translation}”</p>
          )}
        </blockquote>
        <figcaption className="mt-3 text-sm font-medium text-muted-foreground">— {chapter.quote.by}</figcaption>
      </figure>,
    );
  if (extra) steps.push(<div key="extra">{extra}</div>);
  return { header, steps };
}

/**
 * Desktop: the whole scene (text and illustration) is pinned under the navbar
 * while the user scrolls through it. Scrolling plays the drawing and brings in
 * the copy one block at a time, so text and picture move together. If the copy
 * is taller than the screen, it glides up as later blocks arrive.
 */
function PinnedScene({
  chapter,
  index,
  titleId,
  extra,
}: {
  chapter: Chapter;
  index: number;
  titleId: string;
  extra?: React.ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const flip = index % 2 === 1;
  const { header, steps } = useBlocks(chapter, index, titleId, extra);

  const heightVh = 100 + Math.max(steps.length, 2) * STEP_VH + 40;
  const { scrollYProgress: p } = useScroll({ target: section, offset: [`start ${ENTER}`, "end end"] });
  // progress at which the scene pins (section top reaches the top of the screen)
  const pin = ENTER / (ENTER + heightVh / 100 - 1);
  const first = pin + 0.02;
  const last = 0.8;
  const span = (last - first) / steps.length;
  const visualP = useTransform(p, [0.02, 0.88], [0, 1], { clamp: true });

  // copy taller than its box: slide it up as the later blocks come in
  const [overflow, setOverflow] = useState(0);
  useLayoutEffect(() => {
    const measure = () => {
      if (box.current && copy.current) {
        const extra = copy.current.offsetHeight - box.current.clientHeight;
        setOverflow(extra > 0 ? extra + 16 : 0);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    if (copy.current) ro.observe(copy.current, { box: "border-box" });
    return () => ro.disconnect();
  }, []);
  const copyY = useTransform(p, [first + span, last + span * 0.5], [0, -overflow], { clamp: true });

  const Visual = VISUALS[chapter.visual];
  return (
    <section
      id={chapter.id}
      ref={section}
      data-chapter={chapter.id}
      aria-labelledby={titleId}
      style={{ height: `${heightVh}vh` }}
      className={cn("relative border-t border-border/60", flip && "bg-muted/30")}
    >
      <div className="sticky top-0 h-screen overflow-hidden pb-8 pt-28">
        <div className="container mx-auto grid h-full grid-cols-2 items-center gap-16 px-4 pr-20">
          <div className={cn("mx-auto w-full max-w-xl", flip && "order-2")}>
            <VisualFrame label={chapter.visualLabel} mixed={MIXED_CHAPTERS.has(chapter.visual)}>
              <Visual p={visualP} />
            </VisualFrame>
          </div>
          <div
            ref={box}
            className="flex h-full max-h-full flex-col overflow-hidden"
            style={
              overflow > 0
                ? { maskImage: "linear-gradient(to bottom, transparent, #000 3rem)", WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 3rem)" }
                : undefined
            }
          >
            <m.div ref={copy} className={cn("my-auto", overflow > 0 && "pt-12")} style={{ y: copyY }}>
              {header}
              {steps.map((s, i) => (
                <Step key={i} p={p} at={[first + i * span, first + i * span + span * 0.8]}>
                  {s}
                </Step>
              ))}
            </m.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function JourneyScene({
  chapter,
  index,
  desktop,
  extra,
}: {
  chapter: Chapter;
  index: number;
  desktop: boolean;
  /** Extra content under the copy (process steps, sister brands). */
  extra?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const titleId = `${chapter.id}-title`;
  const { header, steps } = useBlocks(chapter, index, titleId, extra);

  if (desktop && !reduce) return <PinnedScene chapter={chapter} index={index} titleId={titleId} extra={extra} />;

  const flip = index % 2 === 1;
  return (
    <section
      id={chapter.id}
      data-chapter={chapter.id}
      aria-labelledby={titleId}
      className={cn("scroll-mt-20 border-t border-border/60", flip && "bg-muted/30")}
    >
      <div className="container mx-auto grid gap-10 px-4 py-16 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pr-20">
        <div className={cn(flip && "lg:order-2")}>
          <FreeVisual chapter={chapter} />
        </div>
        <div>
          <Reveal>{header}</Reveal>
          {steps.map((s, i) => (
            <Reveal key={i} delay={60 + i * 60}>
              {s}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
