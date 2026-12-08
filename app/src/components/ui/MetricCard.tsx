// ui/MetricCard.tsx
import React from 'react';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';


interface MetricData {
  id: string;
  label: string;
  value: string | number;
  trend?: number;
  icon?: LucideIcon; // Changed from React.ComponentType to LucideIcon
  color?: string;
}
interface MetricCardProps {
  metric: MetricData;
}

export const MetricCard: React.FC<MetricCardProps> = ({ metric }) => {
  const Icon = metric.icon;
  const hasPositiveTrend = metric.trend !== undefined && metric.trend > 0;

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-1">
            {metric.label}
          </p>
          <p className="text-3xl font-bold text-gray-900">
            {metric.value}
          </p>
        </div>
        {Icon && (
          <div className={`p-3 rounded-lg ${metric.color || 'bg-blue-100'}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>

      {metric.trend !== undefined && (
        <div className={`flex items-center space-x-1 ${hasPositiveTrend ? 'text-success-600' : 'text-brand-600'}`}>
          {hasPositiveTrend ? (
            <TrendingUp className="w-4 h-4" />
          ) : (
            <TrendingDown className="w-4 h-4" />
          )}
          <span className="text-sm font-semibold">
            {Math.abs(metric.trend)}% vs last period
          </span>
        </div>
      )}
    </div>
  );
};
