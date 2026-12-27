import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, Lock, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAutoCycle } from "./useAutoCycle";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Sample client colours for the preview only; the page itself stays BIGGIFT red. */
const COLOURS = [
  { name: "Red", hex: "#DA251C" },
  { name: "Blue", hex: "#1D4ED8" },
  { name: "Green", hex: "#15803D" },
  { name: "Charcoal", hex: "#1F2937" },
];
const PRODUCTS = [
  { photo: "polo1", label: "Team polo" },
  { photo: "notebook1", label: "Notebook" },
  { photo: "bottle1", label: "Bottle" },
];
const STEPS = ["Submit request", "Consultation", "Store setup", "Go live"];

/**
 * On the Brand Store page a second click leaves the address unchanged, so scroll here too.
 * The second pass corrects for the form sliding up as it is revealed.
 */
function scrollToForm() {
  const align = () => document.getElementById("brand-store-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  align();
  window.setTimeout(align, 1200);
}

/** Version 11 (Brand Store): the visitor brands a sample store and sees it change. */
export function StorefrontHeader() {
  const colour = useAutoCycle(COLOURS.length, 2600);
  const [chosen, setChosen] = useState<number | null>(null);
  const [company, setCompany] = useState("");
  // colours rotate on their own until the visitor picks one
  const index = chosen ?? colour.active;
  const { hex } = COLOURS[index];
  const name = company.trim() || "Your Company";
  const step = useAutoCycle(STEPS.length, 1800);

  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-50">
      <div className="container mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Brand Store</p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            {["Your brand.", "Your own store."].map((text, i) => (
              <m.span
                key={text}
                className={cn("block", i === 1 && "text-brand-600")}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.18 }}
              >
                {text}
              </m.span>
            ))}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
            A private online store with your logo, colours and curated products, ready for your team to order from.
          </p>

          <div className="mt-6 max-w-md rounded-2xl border border-gray-200 bg-white p-4 shadow-lg shadow-black/5">
            <label htmlFor="store-name" className="text-sm font-semibold text-gray-900">Try it with your company name</label>
            <input
              id="store-name"
              value={company}
              maxLength={24}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Type your company name"
              className="mt-2 w-full rounded-xl border border-gray-200 bg-transparent px-4 py-2.5 text-gray-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
            />
            <div role="group" aria-label="Preview colour" className="mt-3 flex items-center gap-3">
              <span className="text-sm text-gray-600">Colour</span>
              {COLOURS.map((c, i) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={i === index}
                  onClick={() => setChosen(i)}
                  className={cn("h-7 w-7 rounded-full border-2 border-[#fff] ring-2 transition-transform", i === index ? "scale-110 ring-gray-900" : "ring-transparent hover:scale-110")}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <Link
            to="/brand-store#brand-store-form"
            onClick={scrollToForm}
            className="group mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-700">
            Request your brand store
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="min-w-0">
          {/* the sample storefront */}
          <m.div
            aria-hidden="true"
            className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-black/15"
            initial={{ opacity: 0, y: 40, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.25 }}
          >
            <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-2.5">
              {[0, 1, 2].map((dot) => <span key={dot} className="h-2.5 w-2.5 rounded-full bg-gray-300" />)}
              <span className="ml-3 flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500">
                <Lock className="h-3 w-3 shrink-0" /> <span className="truncate">{name} · Brand Store</span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3 text-white transition-colors duration-700" style={{ backgroundColor: hex }}>
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff] text-sm font-bold" style={{ color: hex }}>{name.charAt(0).toUpperCase()}</span>
                <span className="truncate font-semibold">{name}</span>
              </span>
              <ShoppingBag className="h-5 w-5 shrink-0" />
            </div>
            <div className="px-5 py-5">
              <AnimatePresence mode="wait" initial={false}>
                <m.p key={hex} className="text-lg font-semibold text-gray-900" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  Welcome kits, ready to order
                </m.p>
              </AnimatePresence>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {PRODUCTS.map((product, i) => (
                  <m.div key={product.photo} className="overflow-hidden rounded-xl border border-gray-200" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.12, duration: 0.5, ease: EASE }}>
                    <div className="relative">
                      <img src={`/images/products/${product.photo}.jpg`} alt="" className="aspect-square w-full object-cover" />
                      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-white transition-colors duration-700" style={{ backgroundColor: hex }}>
                        {name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-semibold text-gray-900">{product.label}</p>
                      <span className="mt-1.5 block rounded-md py-1 text-center text-[11px] font-semibold text-white transition-colors duration-700" style={{ backgroundColor: hex }}>Add</span>
                    </div>
                  </m.div>
                ))}
              </div>
            </div>
          </m.div>

          <ol className="mt-5 grid grid-cols-4 gap-2" {...step.holdProps}>
            {STEPS.map((label, i) => (
              <li key={label} onPointerEnter={() => step.setActive(i)}>
                <span className="block h-1 overflow-hidden rounded-full bg-brand-100">
                  <m.span className="block h-full origin-left bg-brand-600" initial={false} animate={{ scaleX: i <= step.active ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }} />
                </span>
                <span className={cn("mt-2 block text-[11px] font-semibold leading-tight sm:text-sm", i === step.active ? "text-brand-600" : "text-gray-500")}>
                  {i + 1}. {label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </header>
  );
}

export default StorefrontHeader;
