import React from "react";
import { m, useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { brandConfig } from "@/config/brandConfig";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

const SPREADS = [
  { title: "Apparel", text: "Polos, shirts and blazers that carry your logo well.", photo: "polo1" },
  { title: "Bags", text: "Briefcases and carry gear for work and travel.", photo: "briefcase1" },
  { title: "Drinkware", text: "Bottles that stay on the desk all year.", photo: "bottle1" },
  { title: "Stationery", text: "Notebooks and pen sets for every occasion.", photo: "pen-set1" },
];

const face = "absolute inset-0 overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";

function TextPage({ index }: { index: number }) {
  const { title, text } = SPREADS[index];
  return (
    <div className="flex h-full flex-col justify-center bg-white p-4 sm:p-7">
      <p className="text-xs font-semibold text-brand-600">{String(index + 1).padStart(2, "0")}</p>
      <p className="mt-2 text-lg font-bold text-gray-900 sm:text-2xl">{title}</p>
      <span className="mt-3 h-0.5 w-8 bg-brand-600" />
      <p className="mt-3 text-xs leading-relaxed text-gray-600 sm:text-sm">{text}</p>
    </div>
  );
}

const PhotoPage = ({ index }: { index: number }) => (
  <img src={`/images/products/${SPREADS[index].photo}.jpg`} alt="" className="h-full w-full bg-white object-cover" />
);

/** A catalogue that turns its own pages; the cover is the first leaf. */
function Book() {
  const reduce = useReducedMotion();
  // 0 = closed, then one step per spread
  const { active, setActive, holdProps } = useAutoCycle(SPREADS.length + 1, 2800);

  return (
    <div {...holdProps}>
      <button
        type="button"
        onClick={() => setActive((active + 1) % (SPREADS.length + 1))}
        aria-label="Turn the page"
        className="relative mx-auto block aspect-[3/2] w-full max-w-xl text-left"
        style={{ perspective: 1600 }}
      >
        {/* the closed book sits in the middle and slides over as it opens */}
        <m.div className="absolute inset-0" initial={false} animate={{ x: active === 0 ? "-25%" : "0%" }} transition={{ duration: 0.8, ease: EASE }}>
          <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-2xl border border-gray-200 shadow-2xl shadow-black/20">
            <PhotoPage index={SPREADS.length - 1} />
          </div>
          {Array.from({ length: SPREADS.length }, (_, leaf) => {
            const turned = leaf < active;
            return (
              <m.div
                key={leaf}
                className="absolute inset-y-0 left-1/2 w-1/2 origin-left shadow-xl shadow-black/10"
                style={{ transformStyle: "preserve-3d", zIndex: turned ? leaf + 1 : SPREADS.length - leaf }}
                initial={false}
                animate={{ rotateY: turned ? -180 : 0 }}
                transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
              >
                <div className={cn(face, "rounded-r-2xl border border-gray-200")}>
                  {leaf === 0 ? (
                    <div className="flex h-full flex-col justify-between bg-brand-600 p-4 text-white sm:p-7">
                      <img src={brandConfig.logo} alt="" className="h-10 w-fit rounded-lg bg-[#fff] p-1 sm:h-14 sm:p-2" />
                      <p className="text-xl font-bold leading-tight sm:text-3xl">Product<br />Catalogue</p>
                      <p className="text-xs text-white/80">Open to browse</p>
                    </div>
                  ) : (
                    <PhotoPage index={leaf - 1} />
                  )}
                </div>
                <div className={cn(face, "rounded-l-2xl border border-gray-200")} style={{ transform: "rotateY(180deg)" }}>
                  <TextPage index={leaf} />
                </div>
              </m.div>
            );
          })}
        </m.div>
      </button>
      <div aria-hidden="true" className="mt-5 flex justify-center gap-2">
        {Array.from({ length: SPREADS.length + 1 }, (_, i) => (
          <span key={i} className={cn("h-1.5 rounded-full transition-all duration-500", i === active ? "w-7 bg-brand-600" : "w-1.5 bg-brand-600/30")} />
        ))}
      </div>
    </div>
  );
}

type Props = Pick<PageHeaderProps, "searchValue" | "onSearchChange" | "onSearchSubmit"> & {
  categories?: { id: number; name: string }[];
  onPickCategory?: (id: number) => void;
};

/** Version 12 (Catalogue). */
export function CatalogueBookHeader({ categories = [], onPickCategory, ...search }: Props) {
  return (
    <header className="relative overflow-hidden bg-brand-50">
      <div className="container mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Catalogue</p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
            {["Turn the page,", "find the gift."].map((text, i) => (
              <span key={text} className="block overflow-hidden pb-2">
                <m.span className={cn("block", i === 1 && "text-brand-600")} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.8, ease: EASE, delay: 0.1 + i * 0.14 }}>
                  {text}
                </m.span>
              </span>
            ))}
          </h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600">
            Discover our collection of premium corporate gifts and branded merchandise. Find the perfect products to elevate your brand.
          </p>
          <HeaderSearch {...search} searchPlaceholder="Search catalogues..." className="mt-6 max-w-xl" />
          {categories.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {categories.slice(0, 5).map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onPickCategory?.(category.id)}
                  className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:border-brand-600 hover:text-brand-600"
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}
          <a href="/download/full-catalogue.pdf" download className="group mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-700">
            <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
            Download full catalogue
          </a>
        </div>
        <Book />
      </div>
    </header>
  );
}

export default CatalogueBookHeader;
