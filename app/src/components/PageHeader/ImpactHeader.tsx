import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, Lightbulb, Target, TrendingUp } from "lucide-react";
import caseStudyPublicApi, { type CaseStudyPublicResponse } from "@/api/caseStudyPublicApi";
import { cn } from "@/lib/utils";
import { HeaderSearch } from "./HeaderSearch";
import { useAutoCycle } from "./useAutoCycle";
import type { PageHeaderProps } from "./types";

const EASE = [0.22, 1, 0.36, 1] as const;

const STAGES = [
  { key: "challenge", label: "Challenge", icon: Target, general: "What the client needed, and what stood in the way." },
  { key: "solution", label: "Solution", icon: Lightbulb, general: "The gifts, branding and delivery plan we put together." },
  { key: "result", label: "Result", icon: TrendingUp, general: "What changed for the client and their people." },
] as const;

/** Case study fields may carry editor markup; the header shows plain text. */
const plain = (html: string) => new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() ?? "";

type Props = Pick<PageHeaderProps, "searchValue" | "onSearchChange" | "onSearchSubmit">;

/** Version 10 (Case Studies): every story as challenge → solution → result. */
export function ImpactHeader(props: Props) {
  const [studies, setStudies] = useState<CaseStudyPublicResponse[]>([]);
  useEffect(() => {
    // the header still works with its general wording if this fails
    caseStudyPublicApi.getCaseStudies({ page: 1, page_size: 3 }).then((r) => setStudies(r.data ?? []), () => {});
  }, []);

  const stage = useAutoCycle(STAGES.length, 2800);
  const [picked, setPicked] = useState(0);
  const study = studies[picked];

  return (
    <header className="relative overflow-hidden bg-brand-50">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgb(218 37 28 / 0.16) 1px, transparent 1.5px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, #000, transparent 70%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000, transparent 70%)",
        }}
      />
      <div className="container relative mx-auto max-w-7xl px-4 py-10 lg:py-12">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Case studies</p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl xl:text-6xl">
              {["Our success", "stories."].map((text, i) => (
                <m.span
                  key={text}
                  className={cn("mr-3 inline-block", i === 1 && "text-brand-600")}
                  initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.2 }}
                >
                  {text}
                </m.span>
              ))}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
              Discover how organizations across industries have transformed their business relationships and achieved
              remarkable results through strategic corporate gifting initiatives.
            </p>
          </div>
          <div className="min-w-0">
            <HeaderSearch {...props} searchPlaceholder="Search case studies..." />
            <Link to="/contact" className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
              Book a consultation
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {study && (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            {studies.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={i === picked}
                onClick={() => setPicked(i)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  i === picked ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-600",
                )}
              >
                {s.client_name} · {s.industry}
              </button>
            ))}
            <Link to={`/case-studies/${study.slug}`} className="ml-auto text-sm font-semibold text-brand-600 underline-offset-4 hover:underline">
              Read the full story
            </Link>
          </div>
        )}

        <ol className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3" {...stage.holdProps}>
          {STAGES.map(({ key, label, icon: Icon, general }, i) => {
            const lit = i === stage.active;
            const reached = i <= stage.active;
            return (
              <m.li
                key={key}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: lit ? -6 : 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: lit ? 0 : 0.1 * i }}
                onPointerEnter={() => stage.setActive(i)}
                className={cn(
                  "relative rounded-3xl border bg-white p-5 transition-shadow",
                  lit ? "border-brand-600 shadow-xl shadow-brand-600/15" : "border-gray-200",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-500", reached ? "bg-brand-600 text-white" : "bg-brand-100 text-brand-600")}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-lg font-semibold text-gray-900">{label}</p>
                  {/* the line fills as the story moves from one stage to the next */}
                  <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-brand-100">
                    <m.span className="block h-full origin-left bg-brand-600" initial={false} animate={{ scaleX: reached ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} />
                  </span>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <m.p
                    key={study?.id ?? "general"}
                    className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-gray-600"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    {study ? plain(study[key]) : general}
                  </m.p>
                </AnimatePresence>
              </m.li>
            );
          })}
        </ol>
      </div>
    </header>
  );
}

export default ImpactHeader;
