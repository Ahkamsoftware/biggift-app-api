import React, { useEffect, useId, useRef, useState } from "react";
import { m, useScroll } from "motion/react";
import { ChevronUp, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Chapter } from "./data";
import { jumpTo, sceneNumber } from "./util";

/** Which chapter is in the middle of the screen (null while in the intro/closing). */
function useActiveChapter(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set((e.target as HTMLElement).dataset.chapter!, e.isIntersecting));
        setActive(ids.find((id) => seen.get(id)) ?? null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

export function JourneyProgress({ chapters }: { chapters: Chapter[] }) {
  const { scrollYProgress } = useScroll();
  const ids = React.useMemo(() => chapters.map((c) => c.id), [chapters]);
  const active = useActiveChapter(ids);
  const activeIndex = active ? ids.indexOf(active) : -1;

  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    jumpTo(id);
  };

  return (
    <>
      {/* reading progress */}
      <m.div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-brand-600"
        style={{ scaleX: scrollYProgress }}
      />

      {/* desktop chapter rail */}
      <nav aria-label="Chapters" className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 lg:block">
        <ol className="flex flex-col items-end gap-1.5">
          {chapters.map((c, i) => {
            const current = c.id === active;
            return (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  onClick={(e) => go(e, c.id)}
                  aria-current={current ? "step" : undefined}
                  className="group flex items-center gap-2 rounded-full py-0.5 pl-2 outline-none"
                >
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-full border border-border bg-card/95 px-2.5 py-0.5 text-xs font-medium text-foreground shadow-sm transition-opacity",
                      "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                  >
                    <span className="tabular-nums text-muted-foreground">{sceneNumber(i)}</span> {c.nav}
                  </span>
                  <span
                    className={cn(
                      "block rounded-full border-2 transition-all",
                      current ? "h-3.5 w-3.5" : "h-2.5 w-2.5",
                      " group-focus-visible:ring-2 group-focus-visible:ring-brand-600 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background",
                      current
                        ? "border-brand-600 bg-brand-600"
                        : i < activeIndex
                          ? "border-brand-600/60 bg-brand-600/60"
                          : "border-muted-foreground/40 bg-background",
                    )}
                  />
                </a>
              </li>
            );
          })}
          <li className="mt-2">
            <a
              href="#full-story"
              onClick={(e) => go(e, "full-story")}
              className="group flex items-center gap-2 rounded-full outline-none"
            >
              <span className="whitespace-nowrap rounded-full border border-border bg-card/95 px-2.5 py-0.5 text-xs font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                Read as text
              </span>
              <span className="grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-muted-foreground group-hover:text-foreground group-focus-visible:ring-2 group-focus-visible:ring-brand-600">
                <FileText size={12} aria-hidden />
              </span>
            </a>
          </li>
        </ol>
      </nav>

      {/* phone / tablet chapter menu */}
      <div
        ref={wrap}
        className={cn(
          "fixed bottom-4 left-4 z-40 transition-opacity duration-300 lg:hidden",
          active ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden={active ? undefined : true}
      >
        {open && (
          <nav
            id={menuId}
            aria-label="Chapters"
            className="absolute bottom-full left-0 mb-2 max-h-[60vh] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-xl"
          >
            <ol>
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <a
                    href={`#${c.id}`}
                    onClick={(e) => go(e, c.id)}
                    aria-current={c.id === active ? "step" : undefined}
                    className={cn(
                      "flex gap-3 rounded-xl px-3 py-2.5 text-sm outline-none focus-visible:bg-muted",
                      c.id === active ? "bg-brand-600/10 font-semibold text-brand-700 dark:text-brand-100" : "text-foreground hover:bg-muted",
                    )}
                  >
                    <span className="tabular-nums text-muted-foreground">{sceneNumber(i)}</span> {c.nav}
                  </a>
                </li>
              ))}
              <li className="mt-1 border-t border-border pt-1">
                <a
                  href="#full-story"
                  onClick={(e) => go(e, "full-story")}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-muted-foreground outline-none hover:bg-muted focus-visible:bg-muted"
                >
                  <FileText size={14} aria-hidden /> Read the full story as text
                </a>
              </li>
            </ol>
          </nav>
        )}
        <button
          ref={button}
          type="button"
          tabIndex={active ? 0 : -1}
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((o) => !o)}
          className="flex max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-full border border-border bg-card/95 py-2 pl-3 pr-2.5 text-sm font-medium text-foreground shadow-lg backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <span className="tabular-nums text-brand-600">
            {activeIndex >= 0 ? sceneNumber(activeIndex) : "01"}/{String(chapters.length).padStart(2, "0")}
          </span>
          <span className="truncate">{activeIndex >= 0 ? chapters[activeIndex].nav : chapters[0].nav}</span>
          <span className="sr-only">: open the chapter list</span>
          <ChevronUp size={16} aria-hidden className={cn("shrink-0 transition-transform", !open && "rotate-180")} />
        </button>
      </div>
    </>
  );
}
