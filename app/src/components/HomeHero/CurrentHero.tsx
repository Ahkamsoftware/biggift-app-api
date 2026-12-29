import React from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Gift, Users } from "lucide-react";
import { HeroActions } from "@/components/ui/HeroActions";
import { HeroBadge } from "@/components/ui/HeroBadge";
import { HeroDescription } from "@/components/ui/HeroDescription";
import { HeroHeading } from "@/components/ui/HeroHeading";
import { HeroImageCard } from "@/components/ui/HeroImageCard";
import { Reveal } from "@/components/ui/Reveal";
import { StatsGrid } from "@/components/ui/StatsGrid";
import { E, useHeroEdit, useHeroImage } from "./edit";
import { DEFAULTS, type HeroContent } from "./types";

const D = DEFAULTS.versions.current;
const STAT_STYLE = [
  { icon: Users, color: "red" as const, badge: <div className="h-3 w-3 rounded-full bg-success-600" /> },
  { icon: Gift, color: "red" as const, badge: <span className="text-yellow-400">⭐</span> },
  { icon: CheckCircle, color: "green" as const, badge: undefined },
];

/** Version 1: heading, buttons and figures beside one large picture. */
export function CurrentHero({ content: c = D }: { content?: HeroContent["current"] }) {
  const navigate = useNavigate();
  const image = useHeroImage();
  const { editing } = useHeroEdit();
  const go = (to: string) => (/^https?:/i.test(to) ? window.location.assign(to) : navigate(to || "/"));
  // customers see plain strings (which animate); the mockup gets editable spans
  const text = (p: string, v: string) => (editing ? <E p={p} v={v} /> : v);
  const show = (...values: string[]) => editing || values.some(Boolean);

  return (
    <section className="overflow-hidden bg-white px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto mt-16 max-w-7xl">
        {show(c.badge) && <HeroBadge text={text("badge", c.badge)} icon={Gift} color="red" />}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="space-y-8">
            <HeroHeading title={text("title", c.title)} highlight={text("highlight", c.highlight)} />
            <div className="h-[3px] w-full bg-gradient-to-r from-brand-600 via-brand-600 to-pink-50" />

            {show(c.description) && (
              <Reveal hero delay={300}>
                <HeroDescription text={text("description", c.description)} />
              </Reveal>
            )}
            <Reveal hero delay={400}>
              <HeroActions
                primaryLabel={text("primaryLabel", c.primaryLabel)}
                secondaryLabel={show(c.secondaryLabel) ? text("secondaryLabel", c.secondaryLabel) : undefined}
                onPrimaryClick={() => go(c.primaryLink)}
                onSecondaryClick={() => go(c.secondaryLink)}
              />
            </Reveal>
            <StatsGrid
              stats={c.stats
                .map((stat, i) => ({ ...STAT_STYLE[i], value: text(`stats.${i}.value`, stat.value), label: text(`stats.${i}.label`, stat.label), shown: show(stat.value, stat.label) }))
                .filter((stat) => stat.shown)}
            />
          </div>

          <div>
            <Reveal hero delay={200}>
              <HeroImageCard
                image={image("image", c.image, D.image)}
                alt={c.imageAlt}
                delivery={show(c.deliveryValue, c.deliveryLabel) ? { value: text("deliveryValue", c.deliveryValue), label: text("deliveryLabel", c.deliveryLabel) } : null}
                order={show(c.orderTitle) ? { title: text("orderTitle", c.orderTitle), text: text("orderText", c.orderText) } : null}
                rating={show(c.ratingValue) ? { value: text("ratingValue", c.ratingValue), label: text("ratingLabel", c.ratingLabel), text: text("ratingText", c.ratingText) } : null}
              />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CurrentHero;
