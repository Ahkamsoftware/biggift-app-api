import React from 'react';

interface JourneyItem {
  year: number;
  title: string;
  description: string;
}

interface JourneyTimelineProps {
  journey: JourneyItem[];
}

const JourneyTimeline: React.FC<JourneyTimelineProps> = ({ journey }) => {
  return (
    <section className="py-16 px-4 bg-white">
      <div className="max-w-3xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Our <span className="text-primary">Journey</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            From humble beginnings to becoming a trusted global partner in corporate gifting.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative ml-6 border-l-2 border-dashed border-gray-300">
          {journey.map((item, index) => (
            <div key={index} className="mb-12 ml-8">
              {/* Year Badge */}
              <div className="absolute -left-6 flex items-center justify-center w-12 h-12 bg-brand-600 text-white font-bold rounded-full shadow-md">
                {item.year}
              </div>

              {/* Content */}
              <div className="pl-8">
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  {item.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default JourneyTimeline;
