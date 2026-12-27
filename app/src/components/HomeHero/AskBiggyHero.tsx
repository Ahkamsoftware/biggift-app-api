import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, MessageCircle, RotateCcw } from "lucide-react";
import BiggyMascot from "@/components/Floating/BiggyMascot";
import { brandConfig } from "@/config/brandConfig";

const QUESTIONS = [
  { ask: "Hi, I'm BIGGY! Who are you gifting?", options: ["New joiners", "My team", "Clients", "Leadership"] },
  { ask: "Lovely. What's the occasion?", options: ["Welcome", "Festive season", "Recognition", "Just because"] },
  { ask: "And how many gifts do you need?", options: ["Under 50", "50 to 250", "250 to 1000", "Over 1000"] },
];

/** A suggestion per audience, from the product photos we have. */
const SETS: Record<string, { name: string; items: [string, string][] }> = {
  "New joiners": { name: "a welcome set", items: [["welcome-kit-thumb1", "Diary & pen"], ["bottle1", "Bottle"], ["polo1", "Polo"]] },
  "My team": { name: "a team set", items: [["polo1", "Polo"], ["notebook1", "Notebook"], ["bottle1", "Bottle"]] },
  Clients: { name: "a client set", items: [["pen-set1", "Pen set"], ["notebook1", "Notebook"], ["briefcase1", "Briefcase"]] },
  Leadership: { name: "an executive set", items: [["briefcase1", "Briefcase"], ["pen-set1", "Pen set"], ["blazer1", "Blazer"]] },
};

const bubble = { initial: { opacity: 0, y: 14, scale: 0.92 }, animate: { opacity: 1, y: 0, scale: 1 } };

/** Version 6: the mascot interviews the visitor and suggests a set. */
export function AskBiggyHero() {
  const [answers, setAnswers] = useState<string[]>([]);
  const [typing, setTyping] = useState(true);
  const step = answers.length;
  const done = step === QUESTIONS.length;
  const set = SETS[answers[0]];

  // a short pause before BIGGY "replies"
  useEffect(() => {
    setTyping(true);
    const timer = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(timer);
  }, [step]);

  const message = done ? `Hi BIGGIFT, I'm looking for gifts. For: ${answers[0]}. Occasion: ${answers[1]}. Quantity: ${answers[2]}.` : "";

  return (
    <section className="relative overflow-hidden bg-brand-50">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-2 lg:px-8">
        <div className="text-center lg:text-left">
          <m.div className="hidden lg:inline-block" animate={{ y: [0, -14, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
            <BiggyMascot size={150} still mood={typing ? "thinking" : done ? "happy" : "idle"} />
          </m.div>
          <h1 className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-6xl">
            Not sure what to gift? <span className="text-brand-600">Ask BIGGY.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-gray-600 sm:text-lg lg:mx-0">Three quick questions, one gift set to start from.</p>
          <Link to="/catalogue" className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
            Or browse the catalogue
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="mx-auto flex min-h-[22rem] w-full sm:min-h-[30rem] max-w-xl flex-col rounded-3xl border border-gray-200 bg-white p-4 shadow-2xl shadow-black/10 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900"><BiggyMascot size={30} still /> BIGGY</span>
            <span className="flex gap-1.5" aria-label={`Question ${Math.min(step + 1, 3)} of 3`}>
              {QUESTIONS.map((q, i) => <span key={q.ask} className={`h-1.5 w-6 rounded-full transition-colors ${i < step ? "bg-brand-600" : "bg-brand-100"}`} />)}
            </span>
          </div>

          <div aria-live="polite" className="flex flex-1 flex-col justify-end gap-3">
            {QUESTIONS.slice(0, step).map((q, i) => (
              <React.Fragment key={q.ask}>
                {!done && <p className="max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700">{q.ask}</p>}
                <m.p {...bubble} className="self-end rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2.5 text-sm font-medium text-white">{answers[i]}</m.p>
              </React.Fragment>
            ))}

            {typing ? (
              <div className="flex w-fit gap-1.5 rounded-2xl bg-gray-100 px-4 py-4" aria-label="BIGGY is typing">
                {[0, 1, 2].map((dot) => <m.span key={dot} className="h-2 w-2 rounded-full bg-brand-600" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, delay: dot * 0.12, repeat: Infinity }} />)}
              </div>
            ) : done ? (
              <m.div {...bubble}>
                <p className="w-fit rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700">Here's {set.name} to start from:</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {set.items.map(([photo, label], i) => (
                    <m.figure key={photo} initial={{ opacity: 0, y: 30, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.15 + i * 0.15, type: "spring", stiffness: 200, damping: 15 }} className="overflow-hidden rounded-2xl border border-gray-200">
                      <img src={`/images/products/${photo}.jpg`} alt="" className="aspect-square w-full object-cover" />
                      <figcaption className="px-2 py-1.5 text-center text-xs font-semibold text-gray-900">{label}</figcaption>
                    </m.figure>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a href={`https://wa.me/${brandConfig.contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Get a quote on WhatsApp
                  </a>
                  <button type="button" onClick={() => setAnswers([])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-brand-600">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start again
                  </button>
                </div>
              </m.div>
            ) : (
              <AnimatePresence mode="wait">
                <m.div key={step} {...bubble}>
                  <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2.5 text-sm text-gray-700">{QUESTIONS[step].ask}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {QUESTIONS[step].options.map((option, i) => (
                      <m.button key={option} type="button" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => setAnswers((a) => [...a, option])} className="rounded-2xl border border-gray-200 px-3 py-3 text-sm font-semibold text-gray-900 transition-colors hover:border-brand-600 hover:bg-brand-50">
                        {option}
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
