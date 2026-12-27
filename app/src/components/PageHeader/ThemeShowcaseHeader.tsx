import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { m } from "motion/react";
import { ArrowRight } from "lucide-react";
import themePublicApi, { type ThemePublicResponse } from "@/api/themePublicApi";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Shown only while no themes are published. */
const OCCASIONS = [
  { title: "Welcome kits", text: "Make the first day feel like belonging.", photo: "welcome-kit-thumb1", query: "welcome" },
  { title: "Festive season", text: "Seasonal gifting, planned early.", photo: "pen-set1", query: "festive" },
  { title: "Client appreciation", text: "A thank-you that stays on the desk.", photo: "briefcase1", query: "client" },
  { title: "Team apparel", text: "One look for the whole team.", photo: "polo1", query: "apparel" },
  { title: "Everyday essentials", text: "Useful things people keep using.", photo: "bottle1", query: "essentials" },
];

const plain = (html: string) => new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() ?? "";

type Props = Pick<PageHeaderProps, "searchValue" | "onSearchChange" | "onSearchSubmit">;

/** Version 13 (Themes): a shelf of panels; the highlighted one opens wide. */
export function ThemeShowcaseHeader(props: Props) {
  const [themes, setThemes] = useState<ThemePublicResponse[]>([]);
  useEffect(() => {
    // falls back to the occasions above if there are no themes or the request fails
    themePublicApi.getThemes({ page: 1, page_size: 5 }).then((r) => setThemes(r.data ?? []), () => {});
  }, []);

  const panels = themes.length
    ? themes.map((t) => ({
        title: t.title,
        text: plain(t.description ?? ""),
        image: t.thumbnail_image_url || t.image_url || "/placeholder.svg",
        href: `/themes/${t.slug}`,
        query: "",
      }))
    : OCCASIONS.map((o) => ({ title: o.title, text: o.text, image: `/images/products/${o.photo}.jpg`, href: "", query: o.query }));

  const { active, setActive, holdProps } = useAutoCycle(panels.length, 3200);
  const open = active % panels.length;

  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">BIGGIFT Themes</p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl">
              {["A theme for", "every occasion."].map((text, i) => (
                <m.span
                  key={text}
                  className={cn("mr-3 inline-block", i === 1 && "text-brand-600")}
                  initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.18 }}
                >
                  {text}
                </m.span>
              ))}
            </h1>
          </div>
          <div className="min-w-0">
            <p className="mb-4 text-base leading-relaxed text-gray-600">
              Discover our extensive collection of premium corporate gifts and branded merchandise. Find the perfect products to elevate your brand.
            </p>
            <HeaderSearch {...props} searchPlaceholder="Search themes..." />
          </div>
        </div>

        {/* side by side from md up, stacked on phones */}
        <div className="mt-8 flex h-[30rem] flex-col gap-2 md:h-80 md:flex-row md:gap-3" {...holdProps}>
          {panels.map((panel, i) => {
            const lit = i === open;
            const body = (
              <>
                <img
                  src={panel.image}
                  alt=""
                  className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out-soft motion-reduce:transition-none", lit ? "scale-105" : "scale-125")}
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith("/placeholder.svg")) e.currentTarget.src = "/placeholder.svg";
                  }}
                />
                <span aria-hidden="true" className={cn("absolute inset-0 bg-gradient-to-t from-black/85 to-transparent transition-opacity duration-500", lit ? "opacity-100" : "opacity-70")} />
                {/* closed panels carry a sideways label on wide screens */}
                <span className={cn("absolute bottom-3 left-4 whitespace-nowrap text-sm font-semibold text-white transition-opacity md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:rotate-180 md:[writing-mode:vertical-rl]", lit ? "opacity-0" : "opacity-100 delay-200")}>
                  {panel.title}
                </span>
                <m.span
                  className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-left text-white md:p-6"
                  initial={false}
                  animate={{ opacity: lit ? 1 : 0, y: lit ? 0 : 20 }}
                  transition={{ duration: 0.4, ease: EASE, delay: lit ? 0.3 : 0 }}
                >
                  <span className="min-w-0">
                    <span className="block text-xl font-bold md:text-2xl">{panel.title}</span>
                    <span className="mt-1 line-clamp-2 text-sm text-white/85">{panel.text}</span>
                  </span>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600">
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </span>
                </m.span>
              </>
            );
            const shell = cn(
              "relative block min-h-0 min-w-0 basis-0 overflow-hidden rounded-2xl bg-gray-200 transition-[flex-grow] duration-700 ease-out-soft motion-reduce:transition-none",
              lit ? "grow-[5]" : "grow",
            );
            const lightUp = { onPointerEnter: () => setActive(i), onFocus: () => setActive(i) };
            return panel.href ? (
              <Link key={panel.title} to={panel.href} aria-label={panel.title} className={shell} {...lightUp}>{body}</Link>
            ) : (
              <button
                key={panel.title}
                type="button"
                aria-label={panel.title}
                className={shell}
                {...lightUp}
                onClick={() => {
                  props.onSearchChange(panel.query);
                  props.onSearchSubmit();
                }}
              >
                {body}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

export default ThemeShowcaseHeader;
