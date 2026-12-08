import React from 'react';
import { Heart } from 'lucide-react';

interface FeatureCardProps {
  title: string;
  description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ title, description }) => {
  return (
    <div className="bg-card border border-border rounded-xl p-8 text-center hover:shadow-lg transition-all duration-300 hover:scale-105 relative">
      {/* Icon wrapper */}
      <div className="flex items-center justify-center w-16 h-16 mx-auto rounded-full bg-brand-100 text-brand-600 shadow-lg mb-6">
        <Heart className="w-8 h-8" />
      </div>

      <h3 className="text-xl font-semibold text-foreground mb-3">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
};

export default FeatureCard;
