// sections/KeyResultsSection.tsx
import React from 'react';
import { TrendingUp, TrendingDown, BarChart3, LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { MetricCard } from '@/components/ui/MetricCard';


interface MetricData {
  id: string;
  label: string;
  value: string | number;
  trend?: number;
  icon?: LucideIcon; // Changed from React.ComponentType to LucideIcon
  color?: string;
}
interface KeyResultsSectionProps {
  metrics?: MetricData[];
  isEmpty: boolean;
}

export const KeyResultsSection: React.FC<KeyResultsSectionProps> = ({ 
  metrics = [], 
  isEmpty 
}) => {
  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Key Results</h2>
        <p className="text-gray-600 mt-2">
          Measurable outcomes and business impact
        </p>
      </div>

      {isEmpty ? (
        <EmptyState
          icon={BarChart3}
          title="No metrics available"
          description="Add key performance indicators to showcase the impact of this project"
          actionLabel="Add Metrics"
          onAction={() => console.log('Navigate to add metrics')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {metrics.map((metric) => (
            <MetricCard key={metric.id} metric={metric} />
          ))}
        </div>
      )}
    </section>
  );
};
