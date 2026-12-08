import React from "react";

interface ConsultationBannerProps {
  title?: string;
  description?: string;
  buttonText?: string;
  onButtonClick?: () => void;
}

const ConsultationBanner: React.FC<ConsultationBannerProps> = ({
  title = "Ready to Create Your Brand Store?",
  description = "Join these successful organizations and create a customized brand store that reflects your company's unique identity and serves your team's needs.",
  buttonText = "Request Your Brand Store Demo",
  onButtonClick,
}) => {
  return (
    <section className="bg-gray-50 py-16">
      <div className="container mx-auto px-4 text-center">
        {/* Title */}
        <h2 className="text-2xl md:text-3xl font-semibold text-black mb-4">
          {title}
        </h2>

        {/* Description */}
        <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
          {description}
        </p>

        {/* Button */}
        <button
          onClick={onButtonClick}
          className="bg-brand-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-brand-700 transition-colors"
        >
          {buttonText}
        </button>
      </div>
    </section>
  );
};

export default ConsultationBanner;
