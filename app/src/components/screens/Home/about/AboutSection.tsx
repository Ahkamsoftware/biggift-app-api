import React, { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { CountUp } from "./CountUp";
import { PHOTO, STATS, STORY } from "./content";

function Word({ text, range, progress }: { text: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return <m.span style={{ opacity }}>{text} </m.span>;
}

/** A paragraph whose words light up as the reader scrolls through it. */
function ScrollText({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.55"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      {reduce
        ? text
        : words.map((word, i) => (
            <Word key={i} text={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
    </p>
  );
}

/** Magazine layout. The heading is two words: the second is set in red. */
export default function AboutSection({ lead = "About", highlight = "BIGGIFT" }: { lead?: string; highlight?: string }) {
  const photoRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: photoRef, offset: ["start end", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-12%", "12%"]);

  return (
    <section className="w-full bg-white px-6 py-20 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-brand-600">
              <span className="h-px w-10 bg-brand-600" /> Since 2004
            </p>
            <h2 className="mt-5 text-5xl font-bold leading-[0.95] tracking-tight text-gray-900 md:text-7xl">
              {lead}{" "}
              <br />
              <span className="text-primary">{highlight}</span>
            </h2>
          </div>
          <div className="space-y-8 lg:col-span-8">
            <ScrollText text={STORY[0]} className="text-2xl font-medium leading-snug text-gray-900 md:text-3xl" />
            <ScrollText text={STORY[1]} className="text-lg leading-relaxed text-gray-700 md:text-xl" />
          </div>
        </div>

        <m.div
          ref={photoRef}
          className="relative mt-14 h-[320px] overflow-hidden rounded-[2rem] md:h-[460px]"
          initial={reduce ? false : { clipPath: "inset(18% 22% 18% 22% round 2rem)" }}
          whileInView={{ clipPath: "inset(0% 0% 0% 0% round 2rem)" }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
        >
          <m.img src={PHOTO} alt="Team working" style={{ y: drift }} className="absolute inset-x-0 -top-[15%] h-[130%] w-full object-cover" />
          <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white/95 p-3 pr-5 shadow-xl">
            <img src="/lovable-uploads/iso_badge.svg" alt="ISO badge" className="h-10 w-10" />
            <p className="text-sm font-bold leading-tight text-gray-900">
              ISO 9001:2015
              <span className="block text-xs text-gray-600">Quality Certified</span>
            </p>
          </div>
        </m.div>

        <dl className="mt-14 grid border-y border-gray-200 sm:grid-cols-3 sm:divide-x sm:divide-gray-200">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse items-center py-8">
              <dt className="mt-1 text-sm uppercase tracking-widest text-gray-600">{stat.label}</dt>
              <dd className="text-6xl font-bold tracking-tight text-gray-900 md:text-7xl">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
