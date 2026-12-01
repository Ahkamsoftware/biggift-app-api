import React from 'react';

interface HowItWorksStepProps {
  step: number;
  title: string;
  description: string;
  icon: string;
}

const HowItWorksStep: React.FC<HowItWorksStepProps> = ({ step, title, description, icon }) => {
  return (
    <div className="text-center relative">
      <div className="bg-primary text-primary-foreground w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
        {step}
      </div>
      {/* <div className="text-4xl mb-4">{icon}</div> */}
      <h3 className="text-xl font-bold text-foreground mb-3">{title}</h3>
      <p className="text-black leading-relaxed">{description}</p>
    </div>
  );
};

export default HowItWorksStep;