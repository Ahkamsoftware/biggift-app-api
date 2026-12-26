import React from 'react';
import FeatureCard from './FeatureCard';
import { Gift, Heart, Sparkles } from 'lucide-react';
import FlipText from "@/motion/FlipText";

const HeroSection: React.FC = () => {
  const heroFeatures = [
    {
      title: "Branded Storefront",
      description: "Your company colors, logo, and curated product selection",
    },
    {
      title: "Employee Portal",
      description: "Easy ordering for all team members with approval workflows",
    },
    {
      title: "Admin Control",
      description: "Complete control over budgets, approvals, and reporting",
    },
  ];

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
            <FlipText as="span" onMount className="text-foreground">Create Your Official</FlipText>{' '}
            <FlipText as="span" onMount className="text-primary" startDelay={0.5}>Biggy Brand Store</FlipText>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Empower your employees with a dedicated branded merchandise store.
            Streamline corporate gifting with custom catalogs, seamless ordering,
            and complete administrative control.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {heroFeatures.map((feature, index) => (
            <FeatureCard
              key={index}
              title={feature.title}
              description={feature.description}
             
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
