import React from "react";
import { Theme } from "../../lib/features/themesSlice";

interface ThemeCardProps {
  theme: Theme;
  onViewAll?: () => void;
}

const ThemeCard: React.FC<ThemeCardProps> = ({ theme, onViewAll }) => {
  return (
    <div className="flex flex-col bg-card border border-border rounded-xl overflow-hidden hover:shadow-card-hover transition-all duration-300 ">
      {/* Theme Image */}
      <div className="h-80 bg-muted">
        <img
          src={theme.thumbnail_image_url || "/placeholder.svg"}
          alt={theme.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/placeholder.svg";
          }}
        />
      </div>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-6">
        <h3 className="text-xl font-semibold text-foreground mb-3">
          {theme.title}
        </h3>
        <p className="text-muted-foreground mb-4 leading-relaxed">
          {theme.description}
        </p>

        {/* Key Features */}
        <div className="space-y-2 mb-6">
          <div className="flex flex-wrap gap-2">
            {theme.theme_type && (
              <span className="bg-brand-50 text-primary text-xs px-3 py-1 rounded-full font-medium">
                {theme.theme_type}
              </span>
            )}
            {theme.selection_mode && (
              <span className="bg-brand-50 text-primary text-xs px-3 py-1 rounded-full font-medium">
                {theme.selection_mode}
              </span>
            )}
            {theme.key_features?.map((feature, index) => (
              <span
                key={index}
                className="bg-brand-50 text-primary text-xs px-3 py-1 rounded-full font-medium"
              >
                {feature}
              </span>
            ))}
          </div>
        </div>

        {/* Push button to bottom */}
        <div className="mt-auto">
          <button
            onClick={onViewAll}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-brand-600/90 transition-colors duration-300 flex items-center justify-center gap-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            View All
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThemeCard;
