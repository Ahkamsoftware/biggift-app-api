import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const DWELL_MS = 3000;

interface Banner {
  tag: string;
  title: string;
  text: string;
  cta: string;
  to: string;
  /** Background gradient and accent; seasonal colours stay around the brand red. */
  from: string;
  via: string;
  accent: string;
  /** Product photos arranged on the right; the first is the large one. */
  photos: string[];
}

const p = (name: string) => `/images/products/${name}.jpg`;
const BRANDED_SET = "/lovable-uploads/corp.png";

const BANNERS: Banner[] = [
  { tag: "New Year 2027", title: "Begin the year with thanks.", text: "Desk gifts your clients and team will use every day.", cta: "See New Year ideas", to: "/themes", from: "#1F2937", via: "#7F1D1D", accent: "#FCD34D", photos: [p("pen-set1"), p("notebook1"), p("bottle1")] },
  { tag: "Republic Day", title: "Celebrate the day together.", text: "Office gifting with a touch of the tricolour.", cta: "Plan Republic Day", to: "/themes", from: "#9A3412", via: "#14532D", accent: "#FDBA74", photos: [p("polo1"), p("bottle1"), p("notebook1")] },
  { tag: "Women's Day & Holi", title: "Colour their March.", text: "Thoughtful hampers and personal picks for your people.", cta: "Explore March gifting", to: "/themes", from: "#9D174D", via: "#6D28D9", accent: "#FBCFE8", photos: [p("briefcase1"), p("welcome-kit-thumb1"), p("bottle1")] },
  { tag: "Welcome kits", title: "Make day one unforgettable.", text: "Everything a new joiner needs, carrying your brand.", cta: "Build a welcome kit", to: "/catalogue", from: "#B51E17", via: "#DA251C", accent: "#FFFFFF", photos: [p("welcome-kit-thumb1"), p("notebook1"), p("pen-set1")] },
  { tag: "Diwali gifting", title: "Light up their festive season.", text: "Plan early and send gifts that feel personal at any scale.", cta: "Plan Diwali gifting", to: "/themes", from: "#450A0A", via: "#B45309", accent: "#FDE68A", photos: [BRANDED_SET] },
  { tag: "Team apparel", title: "One team, one look.", text: "Polos, shirts and blazers that carry your logo well.", cta: "Browse apparel", to: "/products?category=Apparels", from: "#0F172A", via: "#1E3A8A", accent: "#BFDBFE", photos: [p("blazer1"), p("shirt1"), p("polo1")] },
];

/** Small lights drifting up, for the festive slides. */
function Lights({ colour }: { colour: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <>
      {[8, 17, 29, 38, 52, 63, 71, 84, 93].map((left, i) => (
        <m.span
          key={left}
          className="absolute rounded-full"
          style={{ left: `${left}%`, bottom: 0, width: 4 + (i % 3) * 3, height: 4 + (i % 3) * 3, background: colour, boxShadow: `0 0 14px 4px ${colour}` }}
          animate={{ y: [0, -520], opacity: [0, 0.8, 0] }}
          transition={{ duration: 6 + (i % 4), delay: i * 0.5, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </>
  );
}

/** Version 4: a full-width seasonal banner carousel. */
export function BannerHero() {
  const [stopped, setStopped] = useState(false);
  const { active, setActive, running: playing, holdProps } = useAutoCycle(BANNERS.length, DWELL_MS, 0, stopped);
  const banner = BANNERS[active];
  const go = (step: number) => setActive((active + step + BANNERS.length) % BANNERS.length);

  return (
    <CarouselFrame banner={banner} index={active} playing={playing} stopped={stopped} holdProps={holdProps} onToggle={() => setStopped((s) => !s)} onGo={go} onPick={setActive} />
  );
}

function CarouselFrame({ banner, index, playing, stopped, holdProps, onToggle, onGo, onPick }: {
  banner: Banner;
  index: number;
  playing: boolean;
  stopped: boolean;
  holdProps: React.HTMLAttributes<HTMLElement>;
  onToggle: () => void;
  onGo: (step: number) => void;
  onPick: (index: number) => void;
}) {
  const [main, ...rest] = banner.photos;
  const control = "flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur hover:bg-black/40";

  return (
    <section aria-roledescription="carousel" aria-label="Seasonal gifting" className="relative h-[calc(100svh-6rem)] min-h-[36rem] overflow-hidden bg-gray-900 text-white" {...holdProps}>
      <AnimatePresence initial={false}>
        <m.div
          key={banner.tag}
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${BANNERS.length}: ${banner.tag}`}
          className="absolute inset-0"
          style={{ background: `linear-gradient(120deg, ${banner.from} 20%, ${banner.via})` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Lights colour={banner.accent} />
          <div className="relative mx-auto grid h-full max-w-7xl grid-cols-1 content-center items-center gap-5 px-5 pb-36 pt-4 sm:px-8 lg:grid-cols-2">
            <div>
              <m.p className="text-xs font-semibold uppercase tracking-[0.3em] sm:text-sm" style={{ color: banner.accent }} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
                {banner.tag}
              </m.p>
              <m.h2 className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-7xl" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.2 }}>
                {banner.title}
              </m.h2>
              <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.35 }}>
                <p className="mt-3 max-w-lg text-base text-white/85 sm:text-lg">{banner.text}</p>
                <Link to={banner.to} className="group mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#fff] px-7 font-semibold text-[#111827] shadow-xl">
                  {banner.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </m.div>
            </div>

            <div aria-hidden="true" className="relative mx-auto aspect-[5/4] w-full max-w-[17rem] sm:max-w-[26rem] lg:max-w-[34rem]">
              <span className="absolute inset-[6%] rounded-full blur-3xl" style={{ background: banner.accent, opacity: 0.25 }} />
              <m.img
                src={main}
                alt=""
                className={cn("absolute rounded-3xl object-cover shadow-2xl", rest.length ? "left-0 top-[6%] h-[88%] w-[62%]" : "left-[10%] top-0 h-full w-[80%]")}
                initial={{ opacity: 0, scale: 0.85, rotate: -5 }}
                animate={{ opacity: 1, scale: 1, rotate: rest.length ? -3 : 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
              />
              {rest.map((photo, i) => (
                <m.img
                  key={photo}
                  src={photo}
                  alt=""
                  className={cn("absolute right-0 h-[44%] w-[40%] rounded-2xl border-4 border-white/90 object-cover shadow-2xl", i ? "bottom-0" : "top-0")}
                  initial={{ opacity: 0, x: 80, rotate: 12 }}
                  animate={{ opacity: 1, x: 0, rotate: i ? -5 : 5 }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.3 + i * 0.12 }}
                />
              ))}
            </div>
          </div>
        </m.div>
      </AnimatePresence>

      <div className="absolute inset-x-0 bottom-20 z-10 flex items-center justify-center gap-3 px-4">
        <button type="button" aria-label="Previous banner" onClick={() => onGo(-1)} className={control}><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex items-center gap-1.5">
          {BANNERS.map((b, i) => (
            <button key={b.tag} type="button" aria-label={`Show ${b.tag}`} aria-current={i === index} onClick={() => onPick(i)} className="py-3">
              <span className={cn("block h-1.5 overflow-hidden rounded-full bg-white/40 transition-all duration-300", i === index ? "w-10" : "w-3")}>
                {i === index && (
                  <m.span key={`${index}-${playing}`} className="block h-full origin-left bg-[#fff]" initial={{ scaleX: playing ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: DWELL_MS / 1000, ease: "linear" }} />
                )}
              </span>
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next banner" onClick={() => onGo(1)} className={control}><ChevronRight className="h-5 w-5" /></button>
        <button type="button" aria-label={stopped ? "Play banners" : "Pause banners"} onClick={onToggle} className={control}>
          {stopped ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </div>
    </section>
  );
}

export default BannerHero;
