import { ArrowRight, Gift, Heart, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import React from "react";
import { FaGift, FaHeart } from "react-icons/fa";
import { TbConfetti } from "react-icons/tb"; // ✅ Confetti icon
import FlipText from "@/motion/FlipText";

const HeroAbout: React.FC = () => {
    const bgIcons = [
    { Icon: Gift, className: "top-10 left-8 w-10 h-10 animate-bounce text-brand-600 opacity-60" },
    { Icon: Gift, className: "top-32 right-16 w-8 h-8 animate-pulse text-brand-600 opacity-40" },
    { Icon: Heart, className: "bottom-16 right-24 w-12 h-12 animate-bounce text-brand-600 opacity-50" },
    { Icon: Sparkles, className: "bottom-20 left-16 w-10 h-10 animate-spin-slow text-brand-600 opacity-40" },
    { Icon: Heart, className: "top-1/3 left-1/2 w-8 h-8 animate-pulse text-brand-600 opacity-40" },
  ];
  return (
     <section className="relative bg-brand-100 py-20 overflow-hidden">
      {/* Floating background icons */}
      {bgIcons.map(({ Icon, className }, idx) => (
        <Icon key={idx} className={`absolute ${className}`} />
      ))}

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">
            <FlipText as="span" onMount className="text-foreground">About</FlipText>{' '}
            <FlipText as="span" onMount className="text-primary" startDelay={0.3}>BIGGIFT</FlipText>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Transforming corporate relationships through thoughtful, high-quality branded merchandise that
          creates lasting impressions and builds meaningful connections.
          </p>
          <Link
            to="/our-journey"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-semibold text-white shadow-md transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Our story: A Journey of Giving <ArrowRight size={18} aria-hidden />
          </Link>
        </div>

      
      </div>
    </section>
 
  );
};

export default HeroAbout;
