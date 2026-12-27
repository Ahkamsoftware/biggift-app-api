import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { m, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";
import { FlipText } from "@/motion/FlipText";
import { Ticker } from "@/motion/Ticker";
import { HeaderSearch } from "./HeaderSearch";
import type { HeaderTopic, PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

/** Ribbon lines that draw themselves across the stage, echoing the bow in the logo. */
const RIBBONS = [
  "M-40 120 C 180 40, 300 260, 200 330 C 100 400, 60 250, 240 240 C 430 230, 420 470, 640 540",
  "M1320 90 C 1120 20, 960 200, 1060 290 C 1160 380, 1230 240, 1080 220 C 880 195, 900 450, 700 540",
];

function GiftBox() {
  const reduce = useReducedMotion();
  const loop = { duration: 3.6, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" } as const;
  return (
    <m.div
      aria-hidden="true"
      className="relative mx-auto h-24 w-24"
      initial={{ scale: 0, rotate: -12 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 }}
    >
      {/* sparks that leave the box as the lid lifts */}
      {!reduce &&
        [
          { x: -44, y: -20 },
          { x: -20, y: -34 },
          { x: 22, y: -36 },
          { x: 46, y: -18 },
        ].map((spark, i) => (
          <m.span
            key={i}
            className="absolute left-[43px] top-[34px]"
            initial={{ opacity: 0 }}
            animate={{ x: [0, 0, spark.x], y: [0, 0, spark.y], opacity: [0, 0, 1, 0], scale: [0.4, 0.4, 1.1] }}
            transition={{ ...loop, delay: i * 0.05 }}
          >
            <Sparkle className="h-2.5 w-2.5 fill-white text-white" />
          </m.span>
        ))}
      <svg viewBox="0 0 96 96" className="h-full w-full overflow-visible">
        <rect x="20" y="46" width="56" height="42" rx="6" fill="#fff" />
        <rect x="43" y="46" width="10" height="42" fill="#FDE4E2" />
        <m.g
          style={{ originX: "0.5px", originY: "0.5px" }}
          animate={reduce ? undefined : { y: [0, -14, -14, 0], rotate: [0, -7, 5, 0] }}
          transition={loop}
        >
          <rect x="14" y="34" width="68" height="14" rx="4" fill="#fff" />
          <rect x="43" y="34" width="10" height="14" fill="#FDE4E2" />
          <path d="M48 34C38 34 27 30 28 23c1-8 15-6 20 11 5-17 19-19 20-11 1 7-10 11-20 11Z" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
        </m.g>
      </svg>
    </m.div>
  );
}

/** Where each floating topic tag sits, and how strongly it follows the pointer. */
const SPOTS = [
  { className: "left-[4%] top-[22%]", depth: 28, tilt: -6 },
  { className: "right-[5%] top-[18%]", depth: 40, tilt: 5 },
  { className: "left-[8%] top-[64%]", depth: 46, tilt: 4 },
  { className: "right-[7%] top-[60%]", depth: 24, tilt: -5 },
];

function TopicTag({ topic, spot, index, px, py, onPick }: {
  topic: HeaderTopic;
  spot: (typeof SPOTS)[number];
  index: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  onPick: () => void;
}) {
  const reduce = useReducedMotion();
  const x = useTransform(px, (v) => v * spot.depth);
  const y = useTransform(py, (v) => v * spot.depth);
  const Icon = topic.icon;
  return (
    <m.div className={cn("absolute z-10 hidden xl:block", spot.className)} style={{ x, y }}>
      <m.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 15, delay: 0.8 + index * 0.12 }}
      >
        <m.button
          type="button"
          onClick={onPick}
          animate={reduce ? undefined : { y: [0, -10, 0], rotate: [spot.tilt, spot.tilt * 0.4, spot.tilt] }}
          transition={{ duration: 5 + index, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.08 }}
          className="flex items-center gap-2.5 rounded-2xl border border-white/30 bg-white/15 py-2.5 pl-2.5 pr-4 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff] text-[#DA251C]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          {topic.label}
        </m.button>
      </m.div>
    </m.div>
  );
}

/** Version 2: brand-red stage, centred type, things that open, draw and follow the pointer. */
export function UnwrappedHeader(props: PageHeaderProps) {
  const { eyebrow, description, topics, stories = [], onSearchChange, onSearchSubmit } = props;
  const reduce = useReducedMotion();

  // pointer position, -0.5 to 0.5 from the middle of the stage
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 80, damping: 20 });
  const py = useSpring(rawY, { stiffness: 80, damping: 20 });
  const lightX = useTransform(px, (v) => `${50 + v * 100}%`);
  const lightY = useTransform(py, (v) => `${50 + v * 100}%`);
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${lightX} ${lightY}, rgb(255 255 255 / 0.16), transparent 70%)`;

  useEffect(() => {
    if (!reduce) return;
    rawX.set(0);
    rawY.set(0);
  }, [reduce, rawX, rawY]);

  const pick = (query: string) => {
    onSearchChange(query);
    onSearchSubmit();
  };
  const latest = stories[0];

  return (
    <header className="px-3 sm:px-6">
      <div
        className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand-600 text-white"
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          rawX.set((e.clientX - box.left) / box.width - 0.5);
          rawY.set((e.clientY - box.top) / box.height - 0.5);
        }}
        onPointerLeave={() => {
          rawX.set(0);
          rawY.set(0);
        }}
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-br from-transparent via-transparent to-brand-700" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 0.18) 1px, transparent 1.5px)", backgroundSize: "24px 24px" }}
        />
        <m.div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: spotlight }} />
        <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1280 520" preserveAspectRatio="xMidYMid slice" fill="none">
          {RIBBONS.map((d, i) => (
            <m.path
              key={d}
              d={d}
              stroke="#fff"
              strokeOpacity="0.22"
              strokeWidth="14"
              strokeLinecap="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2.4, ease: EASE, delay: 0.2 + i * 0.25 }}
            />
          ))}
        </svg>

        {topics.slice(0, SPOTS.length).map((topic, i) => (
          <TopicTag key={topic.label} topic={topic} spot={SPOTS[i]} index={i} px={px} py={py} onPick={() => pick(topic.query)} />
        ))}

        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:py-12">
          <GiftBox />

          <m.p {...rise(0.25)} className="mt-3 text-xs font-semibold uppercase tracking-[0.3em] text-white/90">
            {eyebrow}
          </m.p>

          <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            <FlipText as="span" onMount className="block" startDelay={0.3}>Ideas worth</FlipText>
            <FlipText as="span" onMount className="block" startDelay={0.7}>unwrapping.</FlipText>
          </h1>

          <m.p {...rise(0.9)} className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            {description}
          </m.p>

          <m.div {...rise(1.05)} className="mx-auto mt-7 max-w-xl">
            <HeaderSearch {...props} className="border-transparent text-left shadow-2xl shadow-black/20 focus-within:border-transparent focus-within:ring-white/40" />
          </m.div>

          {latest && (
            <m.div {...rise(1.15)} className="mt-5">
              <Link to={latest.href} className="group inline-flex max-w-full items-center gap-2 text-sm text-white">
                <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold uppercase">New</span>
                <span className="truncate underline-offset-4 group-hover:underline">{latest.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </m.div>
          )}

          {/* below xl there is no room for the floating tags */}
          <div className="mt-5 flex flex-wrap justify-center gap-2 xl:hidden">
            {topics.map(({ label, query }) => (
              <button key={label} type="button" onClick={() => pick(query)} className="rounded-full border border-white/40 px-3 py-1 text-sm font-medium hover:bg-white/15">
                {label}
              </button>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="border-t border-white/20 bg-black/10 py-3">
          <Ticker speed={45} fadeWidth={80}>
            {topics.map(({ label, blurb }) => (
              <li key={label} className="flex shrink-0 items-center gap-6 pr-6 text-sm font-medium uppercase tracking-widest">
                <span>{label}</span>
                <Sparkle className="h-3 w-3 fill-white" />
                <span className="text-white/75">{blurb}</span>
                <Sparkle className="h-3 w-3 fill-white" />
              </li>
            ))}
          </Ticker>
        </div>
      </div>
    </header>
  );
}

export default UnwrappedHeader;
