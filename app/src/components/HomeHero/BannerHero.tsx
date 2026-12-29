import React, { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";
import { E, HeroLink, useFocusIndex, useHeroEdit, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type Slide } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK = DEFAULTS.seasonal.seasons[0].slides[0];
const FALLBACK_PHOTO = "/lovable-uploads/corp.png";

/** Small lights drifting up, for the festive slides. */
function Lights({ colour }: { colour: string }) {
  const reduce = useHeroStill();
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

const DEFAULT_SLIDES = DEFAULTS.seasonal.seasons.filter((season) => season.allYear).flatMap((season) => season.slides);

/** Version 4: a full-width seasonal banner carousel. */
export function BannerHero({ slides = DEFAULT_SLIDES, seconds = 3 }: { slides?: Slide[]; seconds?: number }) {
  const { editing } = useHeroEdit();
  const [stopped, setStopped] = useState(false);
  const cycle = useAutoCycle(slides.length, seconds * 1000, 0, stopped || editing);
  const focused = useFocusIndex("slides");
  const active = Math.max(0, Math.min(focused ?? cycle.active, slides.length - 1));
  const slide = slides[active] ?? FALLBACK;
  const go = (step: number) => cycle.setActive((active + step + slides.length) % slides.length);
  const control = "flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur hover:bg-black/40";

  return (
    <section aria-roledescription="carousel" aria-label="Seasonal gifting" className="relative h-[calc(100svh-6rem)] min-h-[36rem] overflow-hidden bg-gray-900 text-white" {...cycle.holdProps}>
      <h1 className="sr-only">BIGGIFT corporate gifting</h1>
      <AnimatePresence initial={false}>
        <m.div
          key={slide.id}
          aria-roledescription="slide"
          role="group"
          aria-label={`${active + 1} of ${slides.length}: ${slide.tag || slide.alt}`}
          className="absolute inset-0"
          style={{ background: `linear-gradient(120deg, ${slide.from} 20%, ${slide.via})` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {slide.layout === "artwork" ? <Artwork slide={slide} index={active} /> : <Composed slide={slide} index={active} />}
        </m.div>
      </AnimatePresence>

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-3 px-4">
          <button type="button" aria-label="Previous banner" onClick={() => go(-1)} className={control}><ChevronLeft className="h-5 w-5" /></button>
          <div className="flex items-center gap-1.5">
            {slides.map((b, i) => (
              <button key={b.id} type="button" aria-label={`Show banner ${i + 1}`} aria-current={i === active} onClick={() => cycle.setActive(i)} className="py-3">
                <span className={cn("block h-1.5 overflow-hidden rounded-full bg-white/40 transition-all duration-300", i === active ? "w-10" : "w-3")}>
                  {i === active && (
                    <m.span key={`${active}-${cycle.running}`} className="block h-full origin-left bg-[#fff]" initial={{ scaleX: cycle.running ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: seconds, ease: "linear" }} />
                  )}
                </span>
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next banner" onClick={() => go(1)} className={control}><ChevronRight className="h-5 w-5" /></button>
          <button type="button" aria-label={stopped ? "Play banners" : "Pause banners"} onClick={() => setStopped((v) => !v)} className={control}>
            {stopped ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      )}
    </section>
  );
}

/** A designed banner: the whole slide is the picture, with its own phone version. */
function Artwork({ slide, index }: { slide: Slide; index: number }) {
  const image = useHeroImage();
  const { editing } = useHeroEdit();
  // the mockup is an iframe, so its width decides which picture is on screen
  const picture = (
    <picture>
      {slide.mobileImage && <source media="(max-width: 767px)" srcSet={slide.mobileImage} />}
      <img
        {...image(`slides.${index}.${slide.mobileImage && editing && window.innerWidth < 768 ? "mobileImage" : "desktopImage"}`, slide.desktopImage, FALLBACK_PHOTO)}
        alt={slide.alt}
        className="h-full w-full object-cover"
      />
    </picture>
  );
  return slide.link ? (
    <HeroLink to={slide.link} className="block h-full w-full">{picture}</HeroLink>
  ) : (
    picture
  );
}

/** Text on a colour wash with product photos beside it. */
function Composed({ slide, index }: { slide: Slide; index: number }) {
  const image = useHeroImage();
  const still = useHeroStill();
  const { editing } = useHeroEdit();
  const p = (field: string) => `slides.${index}.${field}`;
  const photos = slide.photos.map((photo, i) => ({ ...photo, i })).filter((photo) => photo.image || editing);
  const [main, ...rest] = photos;
  const from = <T,>(initial: T) => (still ? (false as const) : initial);

  return (
    <>
      <Lights colour={slide.accent} />
      <div className="relative mx-auto grid h-full max-w-7xl grid-cols-1 content-center items-center gap-5 px-5 pb-24 pt-4 sm:px-8 lg:grid-cols-2">
        <div>
          <m.p className="text-xs font-semibold uppercase tracking-[0.3em] sm:text-sm" style={{ color: slide.accent }} initial={from({ opacity: 0, x: -30 })} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <E p={p("tag")} v={slide.tag} />
          </m.p>
          <m.h2 className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-7xl" initial={from({ opacity: 0, y: 40 })} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.2 }}>
            <E p={p("title")} v={slide.title} />
          </m.h2>
          <m.div initial={from({ opacity: 0, y: 20 })} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.35 }}>
            <p className="mt-3 max-w-lg text-base text-white/85 sm:text-lg"><E p={p("text")} v={slide.text} /></p>
            {(slide.ctaLabel || editing) && (
              <HeroLink to={slide.link} className="group mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#fff] px-7 font-semibold text-[#111827] shadow-xl">
                <E p={p("ctaLabel")} v={slide.ctaLabel} />
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </HeroLink>
            )}
          </m.div>
        </div>

        <div className="relative mx-auto aspect-[5/4] w-full max-w-[17rem] sm:max-w-[26rem] lg:max-w-[34rem]">
          <span aria-hidden="true" className="absolute inset-[6%] rounded-full blur-3xl" style={{ background: slide.accent, opacity: 0.25 }} />
          {main && (
            <m.img
              {...image(p(`photos.${main.i}.image`), main.image, FALLBACK_PHOTO)}
              alt=""
              className={cn("absolute rounded-3xl object-cover shadow-2xl", rest.length ? "left-0 top-[6%] h-[88%] w-[62%]" : "left-[10%] top-0 h-full w-[80%]")}
              initial={from({ opacity: 0, scale: 0.85, rotate: -5 })}
              animate={{ opacity: 1, scale: 1, rotate: rest.length ? -3 : 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
            />
          )}
          {rest.slice(0, 2).map((photo, n) => (
            <m.img
              key={photo.i}
              {...image(p(`photos.${photo.i}.image`), photo.image, FALLBACK_PHOTO)}
              alt=""
              className={cn("absolute right-0 h-[44%] w-[40%] rounded-2xl border-4 border-white/90 object-cover shadow-2xl", n ? "bottom-0" : "top-0")}
              initial={from({ opacity: 0, x: 80, rotate: 12 })}
              animate={{ opacity: 1, x: 0, rotate: n ? -5 : 5 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.3 + n * 0.12 }}
            />
          ))}
        </div>
      </div>
    </>
  );
}

export default BannerHero;
