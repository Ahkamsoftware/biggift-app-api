import React from 'react';

interface ConsultationBannerProps {
  title?: string;
  description?: string;
  primaryButton?: string;
  secondaryButton?: string;
  onPrimaryClick?: () => void;
  onSecondaryClick?: () => void;
}

const ConsultationBanner: React.FC<ConsultationBannerProps> = ({
  title = "Ready to Create Your Success Story?",
  description = "Join these successful organizations and transform your business relationships through strategic corporate gifting. Let's discuss your unique challenges and goals.",
  primaryButton = "Request Consultation",
  secondaryButton = "Browse Catalogue",
  onPrimaryClick,
  onSecondaryClick,
}) => {
  return (
    <div className="bg-primary text-white rounded-xl p-8 text-center mt-16">
      <h2 className="text-3xl font-bold mb-4">{title}</h2>
      <p className="text-lg mb-8 max-w-3xl mx-auto leading-relaxed opacity-95">
        {description}
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
        <button
          type="button"
          onClick={onPrimaryClick}
          className="bg-white text-primary px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
        >
          {primaryButton}
        </button>
        {onSecondaryClick && <button
          type="button"
          onClick={onSecondaryClick}
          className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-brand-600 transition-colors"
        >
          {secondaryButton}
        </button>}
      </div>
    </div>
  );
};

export default ConsultationBanner;