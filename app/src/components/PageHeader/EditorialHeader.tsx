import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowUpRight, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;
const SHUFFLE_MS = 4000;

/** Line slides up out of a mask, the way magazine headlines are set in. */
const line = (delay: number) => ({
  initial: { y: "110%" },
  animate: { y: "0%" },
  transition: { duration: 0.8, ease: EASE, delay },
});

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

/** Position of a card in the deck: 0 is in front. */
const DECK = [
  { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
  { x: 34, y: -22, rotate: 5, scale: 0.94, opacity: 1 },
  { x: 62, y: -40, rotate: 10, scale: 0.88, opacity: 0.85 },
];

function CardDeck({ topics, stories = [], onSearchChange, onSearchSubmit }: PageHeaderProps) {
  const reduce = useReducedMotion();
  const cards = stories.length
    ? stories.slice(0, 4).map((s) => ({ key: s.href, title: s.title, tag: "Latest article", image: s.image, href: s.href, topic: undefined }))
    : topics.map((t) => ({ key: t.label, title: t.blurb, tag: t.label, image: null, href: undefined, topic: t }));

  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = front % cards.length;

  useEffect(() => {
    if (paused || reduce || cards.length < 2) return;
    const timer = setInterval(() => setFront((f) => (f + 1) % cards.length), SHUFFLE_MS);
    return () => clearInterval(timer);
  }, [paused, reduce, cards.length]);

  // the deck leans toward the pointer
  const rx = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - box.left) / box.width - 0.5) * 10);
    rx.set(((e.clientY - box.top) / box.height - 0.5) * -10);
  };

  return (
    <m.div
      {...rise(0.45)}
      className="mx-auto w-full max-w-sm pr-14 pt-10"
      style={{ perspective: 1200 }}
      onPointerEnter={() => setPaused(true)}
      onPointerMove={tilt}
      onPointerLeave={() => {
        setPaused(false);
        rx.set(0);
        ry.set(0);
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <m.div className="relative h-72" style={{ rotateX: rx, rotateY: ry }}>
        {cards.map((card, i) => {
          const depth = (i - active + cards.length) % cards.length;
          const isFront = depth === 0;
          const Icon = card.topic?.icon ?? Gift;
          const body = (
            <>
              <div className="relative flex h-40 items-center justify-center overflow-hidden bg-brand-100">
                {card.image ? (
                  <img src={card.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <>
                    {[128, 208, 288].map((size) => (
                      <span key={size} className="absolute rounded-full border border-brand-600/20" style={{ width: size, height: size }} />
                    ))}
                    <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
                      <Icon className="h-8 w-8" aria-hidden="true" />
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-end justify-between gap-3 p-5">
                <div className="min-w-0">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-brand-600">{card.tag}</p>
                  <p className="line-clamp-2 text-base font-semibold leading-snug text-gray-900">{card.title}</p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-900 transition-colors group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white">
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </>
          );
          const shell = "group block h-full w-full overflow-hidden rounded-2xl border border-gray-200 bg-white text-left";
          return (
            <m.div
              key={card.key}
              className={cn("absolute inset-0 rounded-2xl shadow-xl shadow-black/10", !isFront && "pointer-events-none")}
              style={{ zIndex: cards.length - depth }}
              initial={false}
              animate={DECK[depth] ?? { ...DECK[2], opacity: 0 }}
              transition={{ type: "spring", stiffness: 120, damping: 18 }}
              aria-hidden={!isFront}
            >
              {card.href ? (
                <Link to={card.href} className={shell} tabIndex={isFront ? 0 : -1}>{body}</Link>
              ) : (
                <button
                  type="button"
                  className={shell}
                  tabIndex={isFront ? 0 : -1}
                  onClick={() => {
                    onSearchChange(card.topic!.query);
                    onSearchSubmit();
                  }}
                >
                  {body}
                </button>
              )}
            </m.div>
          );
        })}
      </m.div>
      <div className="mt-5 flex justify-center gap-1.5">
        {cards.map((card, i) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setFront(i)}
            aria-label={`Show card ${i + 1}: ${card.tag}`}
            aria-current={i === active}
            className="p-1"
          >
            <span className={cn("block h-1.5 rounded-full transition-all duration-500", i === active ? "w-7 bg-brand-600" : "w-1.5 bg-brand-600/30")} />
          </button>
        ))}
      </div>
    </m.div>
  );
}

const ROTATING = ["clients", "teams", "partners", "milestones"];

/** Version 1: light, split, magazine-like. */
export function EditorialHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, onSearchChange, onSearchSubmit } = props;
  const reduce = useReducedMotion();
  const [word, setWord] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setWord((w) => (w + 1) % ROTATING.length), 2800);
    return () => clearInterval(timer);
  }, [reduce]);

  return (
    <header className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50 to-white">
      {/* fine grid that fades out, plus a slow red glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(rgb(218 37 28 / 0.08) 1px, transparent 1px), linear-gradient(90deg, rgb(218 37 28 / 0.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 70% 80% at 70% 30%, #000, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 80% at 70% 30%, #000, transparent 75%)",
        }}
      />
      <m.div
        aria-hidden="true"
        className="absolute -top-40 right-0 -z-10 h-[30rem] w-[30rem] rounded-full"
        style={{ background: "radial-gradient(circle, rgb(218 37 28 / 0.16), transparent 70%)" }}
        animate={reduce ? undefined : { x: [0, -90, 0], y: [0, 50, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="container mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 lg:grid-cols-[1.25fr_1fr] lg:py-16">
        <div className="text-center lg:text-left">
          <m.p {...rise(0.05)} className="mb-5 flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-brand-600 lg:justify-start">
            <m.span
              aria-hidden="true"
              className="h-0.5 w-10 origin-left bg-brand-600"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
            />
            {eyebrow}
          </m.p>

          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            <span className="sr-only">Gifting ideas for clients, teams, partners and milestones</span>
            <span aria-hidden="true" className="-mb-3 block overflow-hidden pb-3">
              <m.span {...line(0.1)} className="block">Gifting ideas for</m.span>
            </span>
            <span aria-hidden="true" className="block overflow-hidden pb-4">
              <m.span {...line(0.22)} className="block">
                <span className="relative inline-block text-brand-600">
                  <AnimatePresence mode="wait" initial={false}>
                    <m.span
                      key={ROTATING[word]}
                      className="inline-block"
                      initial={{ y: "60%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-60%", opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                    >
                      {ROTATING[word]}.
                    </m.span>
                  </AnimatePresence>
                  {/* hand-drawn underline, redrawn for every word */}
                  <svg className="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" fill="none">
                    <m.path
                      key={word}
                      d="M3 9C50 3 130 2 197 6"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.25 }}
                    />
                  </svg>
                </span>
              </m.span>
            </span>
          </h1>

          <m.p {...rise(0.4)} className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg lg:mx-0">
            {description}
          </m.p>

          <m.div {...rise(0.5)} className="mx-auto mt-7 max-w-xl lg:mx-0">
            <HeaderSearch {...props} />
          </m.div>

          <div className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
            {topics.map(({ label, query, icon: Icon }, i) => (
              <m.button
                key={label}
                type="button"
                {...rise(0.6 + i * 0.07)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  onSearchChange(query);
                  onSearchSubmit();
                }}
                className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-600"
              >
                <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {label}
              </m.button>
            ))}
          </div>
        </div>

        <CardDeck {...props} />
      </div>
    </header>
  );
}

export default EditorialHeader;
