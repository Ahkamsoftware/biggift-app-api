// components/MetricCard.tsx
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  trend: string;
  icon: LucideIcon;
  color: string;
  trendType?: 'up' | 'down';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  trend,
  icon: Icon,
  color,
  trendType = 'up'
}) => {
  const trendColor = trendType === 'up' ? 'text-success-600' : 'text-brand-600';
  const TrendIcon = trendType === 'up' ? TrendingUp : TrendingDown;

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 mb-2">
              {title}
            </p>
            <p className="text-3xl font-bold text-gray-900 mb-3">
              {value}
            </p>
            <div className={`flex items-center ${trendColor} text-sm font-medium`}>
              <TrendIcon className="w-4 h-4 mr-1" />
              <span>{trend} vs last month</span>
            </div>
          </div>
          <div className={`p-4 mt-2 rounded-lg ${color} flex items-center justify-center flex-shrink-0`}>
  <Icon className="w-6 h-6 text-white" />
</div>
        </div>
      </CardContent>
    </Card>
  );
};
