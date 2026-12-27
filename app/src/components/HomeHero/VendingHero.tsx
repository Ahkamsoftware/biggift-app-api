import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import { brandConfig } from "@/config/brandConfig";
import { cn } from "@/lib/utils";

const SHELVES = [
  ["A1", "bottle1", "Bottle"],
  ["A2", "notebook1", "Notebook"],
  ["A3", "pen-set1", "Pen set"],
  ["B1", "polo1", "Polo"],
  ["B2", "briefcase1", "Briefcase"],
  ["B3", "welcome-kit-thumb1", "Diary set"],
  ["C1", "shirt1", "Shirt"],
  ["C2", "jacket1", "Jacket"],
  ["C3", "blazer1", "Blazer"],
].map(([code, photo, name]) => ({ code, name, src: `/images/products/${photo}.jpg` }));

type Slot = (typeof SHELVES)[number];

/** Version 11: a vending machine that drops gifts into a shortlist. */
export function VendingHero() {
  const [picks, setPicks] = useState<Slot[]>([]);
  const [last, setLast] = useState<{ slot: Slot; drop: number } | null>(null);

  const vend = (slot: Slot) => {
    setLast((previous) => ({ slot, drop: (previous?.drop ?? 0) + 1 }));
    setPicks((current) => (current.some((p) => p.code === slot.code) ? current : [...current, slot]));
  };

  const message = `Hi BIGGIFT, please quote these for me: ${picks.map((p) => p.name).join(", ")}.`;

  return (
    <section className="relative overflow-hidden bg-brand-50">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 pb-24 pt-8 sm:px-6 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-gray-900 sm:text-6xl">
            Press a button. <span className="text-brand-600">Drop a gift.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-gray-600 sm:text-lg lg:mx-0">Pick what you like from the machine, and we will quote it with your branding.</p>

          <div aria-live="polite" className="mt-5 flex min-h-[2.75rem] flex-wrap justify-center gap-2 lg:justify-start">
            {picks.length === 0 && <p className="self-center text-sm text-gray-500">Your tray is empty.</p>}
            <AnimatePresence>
              {picks.map((pick) => (
                <m.button key={pick.code} type="button" aria-label={`Remove ${pick.name}`} onClick={() => setPicks((c) => c.filter((p) => p.code !== pick.code))} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-900">
                  {pick.name} <X className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                </m.button>
              ))}
            </AnimatePresence>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
            {picks.length > 0 && (
              <a href={`https://wa.me/${brandConfig.contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Get a quote on WhatsApp
              </a>
            )}
            <Link to="/catalogue" className="group inline-flex items-center gap-2 font-semibold text-brand-600">
              Explore Catalogue
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* the machine keeps its own colours in both themes */}
        <div className="mx-auto w-full max-w-md rounded-[2rem] bg-[#B51E17] p-4 shadow-2xl shadow-black/25">
          <p className="pb-3 text-center text-sm font-bold uppercase tracking-[0.4em] text-[#fff]">Biggift</p>
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#1c1c22] p-2">
            {SHELVES.map((slot) => {
              const picked = picks.some((p) => p.code === slot.code);
              return (
                <m.button key={slot.code} type="button" aria-pressed={picked} aria-label={`Drop ${slot.name}`} onClick={() => vend(slot)} whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }} className="rounded-xl bg-[#2a2a33] p-1.5">
                  <img src={slot.src} alt="" className="h-20 w-full rounded-lg object-cover sm:h-24 lg:h-[min(12vh,7rem)]" />
                  <span className={cn("mt-1.5 block rounded-md py-0.5 text-xs font-bold", picked ? "bg-[#DA251C] text-[#fff]" : "bg-[#fff] text-[#111827]")}>{slot.code}</span>
                </m.button>
              );
            })}
          </div>
          {/* delivery tray */}
          <div aria-hidden="true" className="relative mt-3 flex h-24 items-end justify-center overflow-hidden rounded-2xl bg-[#1c1c22] pb-2">
            {last ? (
              <m.img key={last.drop} src={last.slot.src} alt="" className="h-20 w-20 rounded-xl object-cover shadow-xl" initial={{ y: -110, rotate: -30 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 320, damping: 14 }} />
            ) : (
              <span className="mb-7 text-xs font-semibold uppercase tracking-[0.3em] text-[#9ca3af]">Collect here</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default VendingHero;
