import React from 'react';

interface Stat {
  metric: string;
  description: string;
  icon: string;
}

interface StatsBoxProps {
  title?: string;
  stats: Stat[];
}

const StatsBox: React.FC<StatsBoxProps> = ({ 
  title = "Outstanding Results", 
  stats 
}) => {
  return (
    <div className="bg-success-50 rounded-xl p-8 mt-12">
      <h2 className="text-2xl font-bold text-foreground mb-8 text-center">
        {title}
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="flex items-start space-x-4 bg-white rounded-lg p-6 shadow-sm"
          >
            <div className="w-8 h-8 bg-success-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <svg className="w-5 h-5 text-success-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="font-bold text-lg text-brand-600 mb-1">
                {stat.metric}
              </p>
              <p className="text-muted-foreground">
                {stat.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsBox;