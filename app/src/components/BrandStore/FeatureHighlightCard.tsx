import React from "react";
import { Feature } from "../../lib/features/brandStorreSlice";

interface FeatureHighlightCardProps {
  feature: Feature;
}

const FeatureHighlightCard: React.FC<FeatureHighlightCardProps> = ({ feature }) => {
  return (
    <div className="interactive-card group bg-white border border-gray-100 rounded-xl p-6 flex items-start">
      {/* Left side - Icon wrapper */}
      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-brand-50 mr-4 shrink-0 transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-6 h-6 text-brand-600"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </div>

      {/* Right side - Content */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {feature.title}
        </h3>
        <p className="text-gray-600 text-sm leading-relaxed">
          {feature.description}
        </p>
      </div>
    </div>
  );
};

export default FeatureHighlightCard;
