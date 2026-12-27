import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, Check, MessageCircle, Plus } from "lucide-react";
import { brandConfig } from "@/config/brandConfig";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const ITEMS = [
  { id: "notebook", label: "Notebook", photo: "notebook1" },
  { id: "bottle", label: "Bottle", photo: "bottle1" },
  { id: "pen", label: "Pen set", photo: "pen-set1" },
  { id: "polo", label: "Polo", photo: "polo1" },
  { id: "bag", label: "Briefcase", photo: "briefcase1" },
  { id: "diary", label: "Diary & pen", photo: "welcome-kit-thumb1" },
];
const src = (photo: string) => `/images/products/${photo}.jpg`;

/** Version 2: the visitor packs their own gift box. */
export function GiftBoxHero() {
  const [picked, setPicked] = useState<string[]>(["notebook", "bottle", "pen"]);
  const [company, setCompany] = useState("");
  const inBox = picked.map((id) => ITEMS.find((item) => item.id === id)!);
  const name = company.trim();

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const message = `Hi BIGGIFT, I'd like a quote for a gift box${name ? ` for ${name}` : ""} with: ${inBox.map((i) => i.label).join(", ")}.`;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-50">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-6 sm:px-6 lg:min-h-[calc(100vh-6rem)] lg:grid-cols-2 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Corporate gifting made simple</p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            {["Build the gift", "they'll keep."].map((text, i) => (
              <span key={text} className="block overflow-hidden pb-2">
                <m.span className={cn("block", i === 1 && "text-brand-600")} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.8, ease: EASE, delay: 0.1 + i * 0.14 }}>
                  {text}
                </m.span>
              </span>
            ))}
          </h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600">
            Pick a few things, add your company name and watch your box come together.
          </p>

          <div role="group" aria-label="Choose gifts for your box" className="mt-4 grid max-w-xl grid-cols-3 gap-2 sm:gap-3">
            {ITEMS.map((item, i) => {
              const on = picked.includes(item.id);
              return (
                <m.button
                  key={item.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(item.id)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  className={cn("relative rounded-2xl border bg-white p-2 text-left transition-colors", on ? "border-brand-600 ring-2 ring-brand-600/20" : "border-gray-200")}
                >
                  <img src={src(item.photo)} alt="" className="aspect-[2/1] w-full rounded-xl bg-[#fff] object-contain" />
                  <span className="mt-1.5 flex items-center justify-between gap-1 text-xs font-semibold text-gray-900 sm:text-sm">
                    <span className="truncate">{item.label}</span>
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", on ? "bg-brand-600 text-white" : "bg-brand-100 text-brand-600")}>
                      {on ? <Check className="h-3 w-3" aria-hidden="true" /> : <Plus className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </span>
                </m.button>
              );
            })}
          </div>

          <input
            value={company}
            maxLength={22}
            onChange={(e) => setCompany(e.target.value)}
            aria-label="Your company name"
            placeholder="Your company name"
            className="mt-3 w-full max-w-xl rounded-full border border-gray-200 bg-white px-5 py-3 text-gray-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          />

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={`https://wa.me/${brandConfig.contact.whatsapp}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!inBox.length}
              className={cn("inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-700", !inBox.length && "pointer-events-none opacity-50")}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Get a quote on WhatsApp
            </a>
            <Link to="/catalogue" className="group inline-flex h-12 items-center gap-2 rounded-full border border-gray-200 bg-white px-6 font-semibold text-gray-900 hover:border-brand-600 hover:text-brand-600">
              Explore catalogue
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* the box: lid behind, gifts in the middle, front panel on top of them */}
        <div className="relative mx-auto h-[22rem] w-full max-w-xl sm:h-[30rem]">
          <p aria-live="polite" className="absolute right-0 top-0 z-30 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-gray-900 shadow-md">
            <m.span key={inBox.length} className="mr-1 inline-block text-brand-600" initial={{ scale: 2 }} animate={{ scale: 1 }}>{inBox.length}</m.span>
            {inBox.length === 1 ? "item" : "items"} in your box
          </p>

          <m.div
            aria-hidden="true"
            className="absolute inset-x-[10%] bottom-[34%] flex h-[42%] origin-bottom items-start justify-center rounded-2xl bg-brand-700 pt-4 shadow-2xl sm:pt-6"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 13, delay: 0.25 }}
          >
            <span className="max-w-[80%] truncate rounded-lg bg-[#fff] px-4 py-1.5 text-sm font-bold text-[#B51E17] sm:text-lg">{name || "Your company"}</span>
          </m.div>

          <div aria-hidden="true" className="absolute inset-x-[6%] bottom-[28%] z-10 flex items-end justify-center">
            <AnimatePresence>
              {inBox.map((item, i) => {
                const offset = i - (inBox.length - 1) / 2;
                return (
                  <m.img
                    key={item.id}
                    src={src(item.photo)}
                    alt=""
                    className="aspect-square w-[30%] shrink-0 rounded-2xl border-4 border-[#fff] object-cover shadow-xl"
                    style={{ marginLeft: i ? `-${Math.max(0, inBox.length * 30 - 92) / Math.max(inBox.length - 1, 1)}%` : 0 }}
                    initial={{ y: -260, opacity: 0, rotate: -30, scale: 0.6 }}
                    animate={{ y: Math.abs(offset) * 8, opacity: 1, rotate: offset * 6, scale: 1 }}
                    exit={{ y: -200, opacity: 0, rotate: 30, scale: 0.5 }}
                    transition={{ type: "spring", stiffness: 180, damping: 17 }}
                  />
                );
              })}
            </AnimatePresence>
          </div>

          <m.div
            aria-hidden="true"
            className="absolute inset-x-[4%] bottom-0 z-20 h-[36%] overflow-hidden rounded-2xl bg-brand-600 shadow-2xl shadow-brand-600/30"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <span className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 bg-[#fff]/90" />
            <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#fff] p-3 shadow-lg">
              <img src={brandConfig.logo} alt="" className="h-12 w-auto sm:h-16" />
            </span>
          </m.div>
        </div>
      </div>
    </section>
  );
}

export default GiftBoxHero;
