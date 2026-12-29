import React, { useEffect, useRef, useState } from "react";
import { m, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { E, HeroLink, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

/** 0 before `from`, 1 after `to`. */
const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** True from the two-column breakpoint up. */
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

const paper = {
  backgroundImage:
    "radial-gradient(rgb(255 255 255 / 0.22) 2px, transparent 2.5px), linear-gradient(135deg, #DA251C, #B51E17)",
  backgroundSize: "32px 32px, 100% 100%",
};

/** Version 3: scrolling unties the bow and pulls the wrapping paper apart. */
export function UnwrapHero({ content: c = DEFAULTS.versions.unwrap }: { content?: HeroContent["unwrap"] }) {
  const image = useHeroImage();
  const reduce = useHeroStill();
  const wide = useWide();
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: section, offset: ["start start", "end end"] });

  // 0 → .4 the wrapping opens, .4 → .75 the gifts step aside and the message arrives
  const bowScale = useTransform(p, [0, 0.18], [1, 0]);
  const bowTurn = useTransform(p, [0, 0.18], [0, 120]);
  // opacity is worked out by a function: with plain ranges it did not follow the scroll
  const coverFade = useTransform(p, (v) => 1 - ramp(v, 0, 0.14));
  const left = useTransform(p, [0.14, 0.45], ["0%", "-105%"]);
  const right = useTransform(p, [0.14, 0.45], ["0%", "105%"]);
  const leftTilt = useTransform(p, [0.14, 0.45], [0, -7]);
  const rightTilt = useTransform(p, [0.14, 0.45], [0, 7]);
  const photoScale = useTransform(p, [0.14, 0.45, 0.72], [0.75, 1.12, 1]);
  const photoX = useTransform(p, [0.45, 0.72], ["-50%", "-50%"]);
  const photoLeft = useTransform(p, [0.45, 0.72], ["50%", wide ? "73%" : "50%"]);
  const photoTop = useTransform(p, [0.45, 0.72], ["50%", wide ? "50%" : "76%"]);
  const copy = useTransform(p, (v) => ramp(v, 0.55, 0.75));
  const copyY = useTransform(p, [0.55, 0.75], [60, 0]);

  // the buttons only take clicks and focus once they can be seen
  const [open, setOpen] = useState(false);
  useMotionValueEvent(p, "change", (v) => setOpen(v > 0.6));
  const shown = reduce || open;

  const unwrap = () => {
    const el = section.current;
    if (el) window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight, behavior: "smooth" });
  };

  return (
    // reduced motion: no tall scroll track, just the unwrapped result
    <section ref={section} className={cn("relative bg-brand-50", !reduce && "h-[280vh]")}>
      <div className="sticky top-0 h-screen min-h-[38rem] overflow-hidden">
        <m.div
          className="absolute aspect-square w-[min(72vw,34vh)] overflow-hidden rounded-[2rem] shadow-2xl shadow-black/25 lg:w-[min(40vw,66vh)]"
          style={reduce ? { left: wide ? "73%" : "50%", top: wide ? "50%" : "76%", x: "-50%", y: "-50%" } : { left: photoLeft, top: photoTop, x: photoX, y: "-50%", scale: photoScale }}
        >
          <img {...image("image", c.image, DEFAULTS.versions.unwrap.image)} alt={c.imageAlt} className="h-full w-full object-cover" />
        </m.div>

        <m.div
          className="absolute inset-x-0 top-24 px-5 text-center lg:inset-y-0 lg:left-[6%] lg:right-auto lg:top-0 lg:flex lg:w-[40%] lg:flex-col lg:justify-center lg:px-0 lg:text-left"
          style={reduce ? undefined : { opacity: copy, y: copyY, pointerEvents: shown ? "auto" : "none" }}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600"><E p="eyebrow" v={c.eyebrow} /></p>
          <h1 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            <E p="title" v={c.title} /> <span className="text-brand-600"><E p="highlight" v={c.highlight} /></span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-gray-600 sm:text-lg lg:mx-0">
            <E p="description" v={c.description} />
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3 lg:justify-start">
            <HeroLink to={c.primaryLink} tabIndex={shown ? 0 : -1} className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
              <E p="primaryLabel" v={c.primaryLabel} />
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </HeroLink>
            <HeroLink to={c.secondaryLink} tabIndex={shown ? 0 : -1} className="inline-flex h-12 items-center rounded-full border border-gray-200 bg-white px-6 font-semibold text-gray-900 hover:border-brand-600 hover:text-brand-600">
              <E p="secondaryLabel" v={c.secondaryLabel} />
            </HeroLink>
          </div>
        </m.div>

        {!reduce && (
          <>
            {/* two sheets of wrapping paper, each carrying half of the ribbon */}
            <m.div aria-hidden="true" className="absolute inset-y-0 left-0 w-[50.2%] origin-bottom-left shadow-2xl" style={{ ...paper, x: left, rotate: leftTilt }}>
              <span className="absolute inset-y-0 right-0 w-6 bg-[#fff] sm:w-10" />
            </m.div>
            <m.div aria-hidden="true" className="absolute inset-y-0 right-0 w-[50.2%] origin-bottom-right shadow-2xl" style={{ ...paper, x: right, rotate: rightTilt }}>
              <span className="absolute inset-y-0 left-0 w-6 bg-[#fff] sm:w-10" />
            </m.div>

            <m.div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[34%] w-[min(70vw,26rem)]" style={{ x: "-50%", y: "-50%", scale: bowScale, rotate: bowTurn }}>
              <svg viewBox="0 0 320 180" className="w-full drop-shadow-xl" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
                <path d="M160 90C110 90 40 80 46 42c7-38 80-20 114 48 34-68 107-86 114-48 6 38-64 48-114 48Z" />
                <path d="M160 92 104 164M160 92l56 72" />
              </svg>
            </m.div>

            <m.div className="absolute inset-x-0 bottom-44 flex flex-col items-center px-5 text-center text-white" style={{ opacity: coverFade, pointerEvents: open ? "none" : "auto" }}>
              <p className="rounded-3xl bg-[#B51E17] px-6 py-3 text-2xl font-bold tracking-tight shadow-xl sm:text-4xl"><E p="coverText" v={c.coverText} /></p>
              <button type="button" onClick={unwrap} tabIndex={shown ? -1 : 0} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[#fff] px-6 font-semibold text-[#B51E17] shadow-xl">
                <E p="unwrapLabel" v={c.unwrapLabel} />
                <m.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </m.span>
              </button>
            </m.div>
          </>
        )}
      </div>
    </section>
  );
}

export default UnwrapHero;
