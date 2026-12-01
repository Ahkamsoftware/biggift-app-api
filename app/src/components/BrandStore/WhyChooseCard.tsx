import React from "react";

interface WhyChooseCardProps {
  title: string;
  icon: React.ReactNode;
}

const WhyChooseCard: React.FC<WhyChooseCardProps> = ({ title, icon }) => {
  return (
    <div className="text-center flex flex-col items-center">
      {/* Icon wrapper with slight white background */}
      <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mb-4 transition-transform transform hover:scale-110">
        <div className="text-white">{icon}</div>
      </div>

      {/* Title */}
      <h3 className="text-lg md:text-xl font-semibold text-white">
        {title}
      </h3>
    </div>
  );
};

export default WhyChooseCard;
