// components/MetricsGrid.tsx
import { Users, Package, Store, DollarSign } from 'lucide-react';
import { MetricCard } from './MetricCard';

interface Metric {
  title: string;
  value: string;
  trend: string;
  icon: any;
  color: string;
  trendType?: 'up' | 'down';
}

interface MetricsGridProps {
  metrics?: Metric[];
}

const defaultMetrics: Metric[] = [
  {
    title: "Total Users",
    value: "2,547",
    trend: "+12.5%",
    icon: Users,
    color: "bg-blue-500"
  },
  {
    title: "Active Products",
    value: "1,238",
    trend: "+16.7%",
    icon: Package,
    color: "bg-green-500"
  },
  {
    title: "Brand Stores",
    value: "156",
    trend: "+18.3%",
    icon: Store,
    color: "bg-purple-500"
  },
  {
    title: "Revenue",
    value: "₹8.2L",
    trend: "+23.1%",
    icon: DollarSign,
    color: "bg-orange-500"
  }
];

export const MetricsGrid: React.FC<MetricsGridProps> = ({ 
  metrics = defaultMetrics 
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {metrics.map((metric, index) => (
        <MetricCard
          key={index}
          title={metric.title}
          value={metric.value}
          trend={metric.trend}
          icon={metric.icon}
          color={metric.color}
          trendType={metric.trendType}
        />
      ))}
    </div>
  );
};
