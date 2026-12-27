import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useAutoCycle } from "@/components/PageHeader/useAutoCycle";
import { cn } from "@/lib/utils";

const COLUMNS = 12;
const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Each line must fit in COLUMNS characters. */
const BOARDS = [
  { tab: "Joiners", rows: ["NEW JOINERS", "WELCOME KITS", "ON DAY ONE"] },
  { tab: "Clients", rows: ["YOUR CLIENTS", "PEN SETS", "WITH THANKS"] },
  { tab: "Team", rows: ["YOUR TEAM", "POLO SHIRTS", "EVERY DAY"] },
  { tab: "Leaders", rows: ["LEADERS", "BRIEFCASES", "TO HONOUR"] },
  { tab: "Festive", rows: ["EVERYONE", "FESTIVE SETS", "AT DIWALI"] },
];
const ROW_LABELS = ["For", "Send", "When"];

/** One split-flap tile: it rattles through the alphabet until it reaches its letter. */
function Flap({ target, delay, red }: { target: string; delay: number; red: boolean }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(" ");

  useEffect(() => {
    if (reduce) {
      setShown(target);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    let current = Math.max(0, LETTERS.indexOf(shown));
    const step = () => {
      if (LETTERS[current] === target) return;
      current = (current + 1) % LETTERS.length;
      setShown(LETTERS[current]);
      timer = setTimeout(step, 38);
    };
    timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
    // `shown` is only the starting point of a run, not a trigger
  }, [target, delay, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className={cn("relative flex aspect-[2/3] flex-1 items-center justify-center overflow-hidden rounded-[3px] sm:rounded-md", red ? "bg-[#B51E17]" : "bg-[#24242b]")} style={{ perspective: 200 }}>
      <m.span key={shown} className="text-[clamp(0.9rem,4.4vw,2.4rem)] font-bold leading-none text-[#fff]" initial={reduce ? false : { rotateX: -80 }} animate={{ rotateX: 0 }} transition={{ duration: 0.06 }}>
        {shown}
      </m.span>
      {/* the hinge across the middle of the tile */}
      <span className="absolute inset-x-0 top-1/2 h-px bg-[#000000b3]" />
    </span>
  );
}

/** Version 10: an airport-style board announcing who gets what, and when. */
export function FlipBoardHero() {
  const [stopped, setStopped] = useState(false);
  const { active, setActive, holdProps } = useAutoCycle(BOARDS.length, 4200, 0, stopped);
  const board = BOARDS[active];

  return (
    <section className="flex min-h-[calc(100svh-6rem)] flex-col items-center justify-center bg-[#0f0f13] px-3 pb-32 pt-5 text-center sm:pb-20">
      <p className="text-xs font-semibold uppercase tracking-[0.4em] text-[#FCA5A5]">Gifting departures</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#fff] sm:text-5xl">Where is your next gift headed?</h1>

      <div className="mt-4 w-full max-w-[42rem] rounded-2xl border border-[#ffffff1f] bg-[#17171d] p-3 shadow-2xl sm:rounded-3xl sm:p-5" {...holdProps}>
        <p className="sr-only">{board.rows.map((text, i) => `${ROW_LABELS[i]}: ${text.toLowerCase()}`).join(". ")}</p>
        {board.rows.map((text, row) => (
          <div key={ROW_LABELS[row]} aria-hidden="true" className="mt-2 first:mt-0 sm:mt-3">
            <p className="mb-1 text-left text-[10px] font-semibold uppercase tracking-[0.3em] text-[#9ca3af] sm:text-xs">{ROW_LABELS[row]}</p>
            <div className="flex gap-[3px] sm:gap-1.5">
              {Array.from(text.padEnd(COLUMNS)).map((letter, i) => (
                <Flap key={i} target={letter} delay={row * 160 + i * 45} red={row === 1} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {BOARDS.map((item, i) => (
          <button key={item.tab} type="button" aria-pressed={i === active} onClick={() => setActive(i)} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", i === active ? "border-brand-600 bg-brand-600 text-white" : "border-[#ffffff33] text-[#d1d5db] hover:border-[#fff]")}>
            {item.tab}
          </button>
        ))}
        <button type="button" aria-label={stopped ? "Play board" : "Pause board"} onClick={() => setStopped((s) => !s)} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffffff33] text-[#fff]">
          {stopped ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </div>

      <Link to="/catalogue" className="group mt-4 inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#fff] px-7 font-semibold text-[#111827]">
        Explore Catalogue
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </section>
  );
}

export default FlipBoardHero;
