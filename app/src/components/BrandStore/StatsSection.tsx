import React from 'react';
import { Store, Users, Package, Clock } from 'lucide-react';

const StatsSection: React.FC = () => {
  const stats = [
    {
      number: "50+",
      label: "Active Brand Stores",
      icon: <Store className="w-10 h-10 text-brand-600 mx-auto" strokeWidth={1.5} />,
    },
    {
      number: "10K+",
      label: "Active Users",
      icon: <Users className="w-10 h-10 text-brand-600 mx-auto" strokeWidth={1.5} />,
    },
    {
      number: "10K+",
      label: "Orders Processed",
      icon: <Package className="w-10 h-10 text-brand-600 mx-auto" strokeWidth={1.5} />,
    },
    {
      number: "99%",
      label: "Uptime",
      icon: <Clock className="w-10 h-10 text-brand-600 mx-auto" strokeWidth={1.5} />,
    },
  ];

  return (
    <section className="py-16 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              {/* Icon */}
              <div className="flex items-center justify-center mb-4">
                {stat.icon}
              </div>
              {/* Number */}
              <div className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {stat.number}
              </div>
              {/* Label */}
              <p className="text-muted-foreground text-sm md:text-base">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
