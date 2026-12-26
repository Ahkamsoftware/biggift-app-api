import React from "react";
import { Gift, Heart, Sparkles } from 'lucide-react';
import FlipText from "@/motion/FlipText";

const HeroSection: React.FC = () => {


  return (
    <section className="bg-brand-50 relative overflow-hidden py-16 px-2">
      {/* Decorative floating icons */}
      <div className="absolute inset-0 pointer-events-none">
        <Gift
          className="absolute top-10 left-5 w-12 h-12 opacity-60 text-brand-600"
          
        />
        <Sparkles
          className="absolute top-20 right-8 w-10 h-10 opacity-50 text-brand-600"
          
        />
        <Heart
          className="absolute bottom-12 left-12 w-8 h-8 opacity-40 text-brand-600"
        
        />
        <Gift
          className="absolute bottom-20 right-16 w-14 h-14 opacity-30  text-brand-600"
        
        />
      </div>

      <div className="container mx-auto text-center relative z-10">
        <h1 className="text-4xl md:text-5xl font-bold mb-6">
          <FlipText as="span" onMount className="text-foreground">BIGGIFT</FlipText>{' '}
          <FlipText as="span" onMount className="text-primary" startDelay={0.3}>Themes</FlipText>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
          Discover our extensive collection of premium corporate gifts and
          branded merchandise. Find the perfect products to elevate your brand.
        </p>
        
      </div>
    </section>
  );
};

export default HeroSection;
