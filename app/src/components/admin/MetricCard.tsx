// components/admin/MetricCard.tsx
import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  change: string;
  isPositive: boolean;
  icon: LucideIcon;
  color: string;
  iconColor: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  isPositive,
  icon: Icon,
  color,
  iconColor,
}) => {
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
          <div className="flex items-center gap-1 mt-2">
            {isPositive ? (
              <ArrowUpRight className="w-3.5 h-3.5 text-success-600" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 text-brand-600" />
            )}
            <p className={`text-xs font-medium ${isPositive ? 'text-success-600' : 'text-brand-600'}`}>
              {change}
            </p>
          </div>
        </div>
         <div className={`p-4 mt-2 rounded-lg ${color} flex items-center justify-center flex-shrink-0`}>
  <Icon className={`w-5 h-5 ${iconColor}`} />
</div>
      </div>
      </CardContent>
    </Card>
  );
};
