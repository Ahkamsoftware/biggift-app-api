import React from "react";
import { m, useReducedMotion, type TargetAndTransition } from "motion/react";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAutoCycle } from "./useAutoCycle";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Each icon moves in its own way while its card is lit. */
const ICON_MOVES: TargetAndTransition[] = [
  { y: [0, -10, 0], x: [0, 6, 0] },
  { rotate: [0, -18, 14, -8, 0], scale: [1, 1.2, 1] },
  { rotate: [0, 12, -12, 12, 0] },
  { y: [0, -8, 0], scale: [1, 1.15, 1] },
];

/** Full class names, so Tailwind can find them. */
const TONES = {
  brand: { border: "border-gray-200", flood: "bg-brand-600", icon: "bg-brand-100 text-brand-600", litIcon: "text-[#DA251C]" },
  blue: { border: "border-blue-300", flood: "bg-blue-600", icon: "bg-blue-50 text-blue-600", litIcon: "text-blue-600" },
  green: { border: "border-green-300", flood: "bg-green-600", icon: "bg-green-50 text-green-600", litIcon: "text-green-600" },
  yellow: { border: "border-yellow-300", flood: "bg-yellow-600", icon: "bg-yellow-50 text-yellow-600", litIcon: "text-yellow-600" },
  purple: { border: "border-purple-300", flood: "bg-purple-600", icon: "bg-purple-50 text-purple-600", litIcon: "text-purple-600" },
  teal: { border: "border-teal-300", flood: "bg-teal-600", icon: "bg-teal-50 text-teal-600", litIcon: "text-teal-600" },
  pink: { border: "border-pink-300", flood: "bg-pink-600", icon: "bg-pink-50 text-pink-600", litIcon: "text-pink-600" },
};

export type SpotlightTone = keyof typeof TONES;

export interface SpotlightCard {
  icon: LucideIcon;
  title: string;
  text: string;
  /** Colour of the card; brand red if left out. */
  color?: SpotlightTone;
  /** Makes the card a button, with an arrow. */
  onClick?: () => void;
}

/** Cards that take turns flooding with their colour from their icon; hovering picks one. */
export function SpotlightCards({ cards, className }: { cards: SpotlightCard[]; className?: string }) {
  const reduce = useReducedMotion();
  const { active, setActive, holdProps } = useAutoCycle(cards.length, 2600);

  return (
    <ul className={cn("grid gap-3 sm:gap-4", className)} {...holdProps}>
      {cards.map((card, i) => {
        const lit = i === active;
        const Icon = card.icon;
        const tone = TONES[card.color ?? "brand"];
        const Body = card.onClick ? "button" : "div";
        return (
          <m.li
            key={card.title}
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 220, damping: 22, delay: 0.1 + i * 0.09 }}
            onPointerEnter={() => setActive(i)}
          >
            <Body
              {...(card.onClick ? { type: "button" as const, onClick: card.onClick, onFocus: () => setActive(i) } : {})}
              className={cn("relative flex h-full min-h-[11rem] w-full flex-col justify-between gap-6 overflow-hidden rounded-3xl border bg-white p-4 text-left sm:p-5", tone.border)}
            >
              <m.span
                aria-hidden="true"
                className={cn("absolute -left-4 -top-4 h-28 w-28 rounded-full", tone.flood)}
                initial={false}
                animate={{ scale: lit ? 9 : 0 }}
                transition={{ duration: 0.6, ease: EASE }}
              />
              <span className="relative flex w-full items-start justify-between">
                <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-300", lit ? cn("bg-[#fff]", tone.litIcon) : tone.icon)}>
                  <m.span
                    className="flex"
                    animate={lit && !reduce ? ICON_MOVES[i % ICON_MOVES.length] : { x: 0, y: 0, rotate: 0, scale: 1 }}
                    transition={{ duration: 1.2, repeat: lit ? Infinity : 0, repeatDelay: 0.3 }}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </m.span>
                </span>
                {card.onClick && (
                  <ArrowUpRight className={cn("h-5 w-5 transition-all duration-300", lit ? "rotate-45 text-white" : "text-gray-400")} aria-hidden="true" />
                )}
              </span>
              <span className="relative block">
                <span role="heading" aria-level={3} className={cn("block text-lg font-semibold transition-colors duration-300", lit ? "text-white" : "text-gray-900")}>
                  {card.title}
                </span>
                <span className={cn("mt-1 block text-sm leading-snug transition-colors duration-300", lit ? "text-white/90" : "text-gray-500")}>{card.text}</span>
              </span>
            </Body>
          </m.li>
        );
      })}
    </ul>
  );
}

export default SpotlightCards;
