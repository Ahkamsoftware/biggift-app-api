import React from "react";
import { CheckCircle, Gift, LucideIcon, Users } from "lucide-react";
import { cn } from "@/lib/utils";

import { HeroBadge } from "@/components/ui/HeroBadge";
import { HeroHeading } from "@/components/ui/HeroHeading";
import { HeroDescription } from "@/components/ui/HeroDescription";
import { HeroActions } from "@/components/ui/HeroActions";
import { HeroImageCard } from "@/components/ui/HeroImageCard";
import { StatsGrid } from "@/components/ui/StatsGrid";
import { Reveal } from "@/components/ui/Reveal";

interface Badge {
  text: string;
  icon?: LucideIcon;
  color?: "red" | "blue" | "green" | "yellow";
}

interface Heading {
  title: string;
  highlight: string;
}

interface Description {
  text: string;
  maxWidth?: string;
}

interface Actions {
  primaryLabel: string;
  secondaryLabel: string;
  onPrimaryClick?: () => void;
  onSecondaryClick?: () => void;
}

interface ImageCard {
  imageSrc: string;
  badges?: string[];
  alt?: string;
}

interface Stat {
  icon: LucideIcon;
  value: string;
  label: string;
  color: "red" | "yellow" | "green" | "blue";
}

interface CorporateGiftingHeroProps {
  badge: Badge;
  heading: Heading;
  description: Description;
  actions: Actions;
  imageCard: ImageCard;
  stats: Stat[];
  className?: string;
}

export function CorporateGiftingHero({
  badge,
  heading,
  description,
  actions,
  imageCard,
  stats,
  className,
}: CorporateGiftingHeroProps) {

  
  return (
    <section className={cn("bg-white py-16 px-4 sm:px-6 lg:px-8 overflow-hidden", className)}>
      <div className="mx-auto max-w-7xl mt-16">
         <HeroBadge {...badge} />
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          {/* Left Content */}
          <div className="space-y-8">
           
            <HeroHeading {...heading} />
            {/* Divider */}
            <div className="h-[3px] w-full bg-gradient-to-r from-brand-600 via-brand-600 to-pink-50" />

            <Reveal hero delay={300}>
              <HeroDescription {...description} />
            </Reveal>
            <Reveal hero delay={400}>
              <HeroActions {...actions} />
            </Reveal>
            <StatsGrid
              stats={[
                {
                  icon: Users,
                  value: "500+",
                  label: "Happy Clients",
                  color: "red",
                  badge: <div className="h-3 w-3 rounded-full bg-success-600" />, // green dot
                },
                {
                  icon: Gift,
                  value: "10K+",
                  label: "Products Delivered",
                  color: "red",
                  badge: <span className="text-yellow-400">⭐</span>, // star badge
                },
                {
                  icon: CheckCircle,
                  value: "10K+",
                  label: "Satisfaction Rate",
                  color: "green",
                },
              ]}
            />
          </div>

          {/* Right Content */}
          <div>
            <Reveal hero delay={200}>
              <HeroImageCard {...imageCard} />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
