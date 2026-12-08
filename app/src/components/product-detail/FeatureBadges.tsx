import { Truck, Shield, Leaf } from 'lucide-react';
export const FeatureBadges = () => {
  const features = [
    { icon: Truck, title: 'Pan India Delivery', color: 'text-purple-500' },
    { icon: Shield, title: 'Quality guarantee & secure payments', color: 'text-blue-500' },
    { icon: Leaf, title: 'Eco Friendly Packaging', color: 'text-success-600' },
  ];

  return (
    <div className="p-4 border rounded-lg bg-white space-y-3 inline-block">
      {features.map((feature, index) => (
        <div key={index} className="flex items-center gap-2">
          <feature.icon className={`h-4 w-4 ${feature.color}`} />
          <span className="text-sm font-medium text-gray-700">
            {feature.title}
          </span>
        </div>
      ))}
    </div>
  );
};
