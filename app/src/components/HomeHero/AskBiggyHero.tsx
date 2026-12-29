import React, { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, MessageCircle, RotateCcw } from "lucide-react";
import BiggyMascot from "@/components/Floating/BiggyMascot";
import { brandConfig } from "@/config/brandConfig";
import { E, HeroLink, useFocusIndex, useHeroImage, useHeroStill } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.biggy;
const bubble = { initial: { opacity: 0, y: 14, scale: 0.92 }, animate: { opacity: 1, y: 0, scale: 1 } };

/** Version 6: the mascot interviews the visitor and suggests a set. */
export function AskBiggyHero({ content: c = D }: { content?: HeroContent["biggy"] }) {
  const image = useHeroImage();
  const still = useHeroStill();
  const [answers, setAnswers] = useState<number[]>([]);
  const [waiting, setWaiting] = useState(true);
  const focusSet = useFocusIndex("sets");
  const focusFollowup = useFocusIndex("followups");

  const questions = [
    { path: "greeting", ask: c.greeting, options: c.sets.map((s, i) => ({ path: `sets.${i}.audience`, label: s.audience })) },
    ...c.followups.map((f, q) => ({ path: `followups.${q}.ask`, ask: f.ask, options: f.options.map((label, i) => ({ path: `followups.${q}.options.${i}`, label })) })),
  ];
  // while editing, show whichever part of the chat the admin is working on
  const shown = focusSet !== null ? [focusSet, 0, 0] : focusFollowup !== null ? [0, 0].slice(0, focusFollowup + 1) : answers;
  const step = shown.length;
  const done = step === questions.length;
  const setIndex = c.sets[shown[0]] ? shown[0] : 0;
  const set = c.sets[setIndex];
  const typing = waiting && !still;
  const answer = (q: number) => questions[q].options[shown[q]] ?? questions[q].options[0];

  // a short pause before BIGGY "replies"
  useEffect(() => {
    setWaiting(true);
    const timer = setTimeout(() => setWaiting(false), 700);
    return () => clearTimeout(timer);
  }, [step]);

  const message = done ? `Hi BIGGIFT, I'm looking for gifts. For: ${answer(0).label}. Choices: ${answer(1).label}, ${answer(2).label}.` : "";

  return (
    <section className="relative overflow-hidden bg-brand-50">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-2 lg:px-8">
        <div className="text-center lg:text-left">
          <m.div className="hidden lg:inline-block" animate={still ? { y: 0 } : { y: [0, -14, 0] }} transition={{ duration: 3, repeat: still ? 0 : Infinity, ease: "easeInOut" }}>
            <BiggyMascot size={150} still mood={typing ? "thinking" : done ? "happy" : "idle"} />
          </m.div>
          <h1 className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-6xl">
            <E p="title" v={c.title} /> <span className="text-brand-600"><E p="highlight" v={c.highlight} /></span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-gray-600 sm:text-lg lg:mx-0"><E p="description" v={c.description} /></p>
          <HeroLink to={c.link} className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
            <E p="linkLabel" v={c.linkLabel} />
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </HeroLink>
        </div>

        <div className="mx-auto flex min-h-[22rem] w-full max-w-xl flex-col rounded-3xl border border-gray-200 bg-white p-4 shadow-2xl shadow-black/10 sm:min-h-[30rem] sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900"><BiggyMascot size={30} still /> BIGGY</span>
            <span className="flex gap-1.5" role="img" aria-label={`Question ${Math.min(step + 1, 3)} of 3`}>
              {questions.map((q, i) => <span key={q.path} className={`h-1.5 w-6 rounded-full transition-colors ${i < step ? "bg-brand-600" : "bg-brand-100"}`} />)}
            </span>
          </div>

          <div aria-live="polite" className="flex flex-1 flex-col justify-end gap-3">
            {questions.slice(0, step).map((q, i) => (
              <React.Fragment key={q.path}>
                {!done && <p className="max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700"><E p={q.path} v={q.ask} /></p>}
                <m.p {...bubble} className="self-end rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2.5 text-sm font-medium text-white"><E p={answer(i).path} v={answer(i).label} /></m.p>
              </React.Fragment>
            ))}

            {typing ? (
              <div className="flex w-fit gap-1.5 rounded-2xl bg-gray-100 px-4 py-4" role="status" aria-label="BIGGY is typing">
                {[0, 1, 2].map((dot) => <m.span key={dot} className="h-2 w-2 rounded-full bg-brand-600" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, delay: dot * 0.12, repeat: Infinity }} />)}
              </div>
            ) : done ? (
              <m.div {...bubble}>
                <p className="w-fit rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700"><E p={`sets.${setIndex}.intro`} v={set.intro} /></p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {set.items.map((item, i) => (
                    <m.figure key={i} initial={still ? false : { opacity: 0, y: 30, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.15 + i * 0.15, type: "spring", stiffness: 200, damping: 15 }} className="overflow-hidden rounded-2xl border border-gray-200">
                      <img {...image(`sets.${setIndex}.items.${i}.image`, item.image, D.sets[0].items[i].image)} alt="" className="aspect-square w-full object-cover" />
                      <figcaption className="px-2 py-1.5 text-center text-xs font-semibold text-gray-900"><E p={`sets.${setIndex}.items.${i}.label`} v={item.label} /></figcaption>
                    </m.figure>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a href={`https://wa.me/${brandConfig.contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> <E p="quoteLabel" v={c.quoteLabel} />
                  </a>
                  <button type="button" onClick={() => setAnswers([])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-brand-600">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> <E p="restartLabel" v={c.restartLabel} />
                  </button>
                </div>
              </m.div>
            ) : (
              <AnimatePresence mode="wait">
                <m.div key={step} {...bubble} initial={still ? false : bubble.initial}>
                  <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700"><E p={questions[step].path} v={questions[step].ask} /></p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {questions[step].options.map((option, i) => (
                      <m.button key={option.path} type="button" initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => setAnswers((a) => [...a, i])} className="rounded-2xl border border-gray-200 px-3 py-3 text-sm font-semibold text-gray-900 transition-colors hover:border-brand-600 hover:bg-brand-50">
                        <E p={option.path} v={option.label} />
                      </m.button>
                    ))}
                  </div>
                </m.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AskBiggyHero;
