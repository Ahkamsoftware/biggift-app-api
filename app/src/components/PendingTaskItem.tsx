// components/PendingTaskItem.tsx
import { Badge } from '@/components/ui/badge';

interface PendingTaskItemProps {
  title: string;
  count: number;
  priority: 'high' | 'medium' | 'low';
  onClick?: () => void;
}

export const PendingTaskItem: React.FC<PendingTaskItemProps> = ({
  title,
  count,
  priority,
  onClick
}) => {
  const priorityColors = {
    high: 'bg-brand-100 text-brand-700',
    medium: 'bg-warning-100 text-warning-700',
    low: 'bg-success-100 text-success-700'
  };

  return (
    <div 
      onClick={onClick}
      className={`flex items-center justify-between p-4 rounded-lg bg-gray-50 ${
        onClick ? 'cursor-pointer hover:bg-gray-100 transition-colors' : ''
      }`}
    >
      <div>
        <p className="font-bold text-gray-600 text-base leading-none mb-1" style={{ fontFamily: 'Poppins' }}>
          {title}
        </p>
        <p className="text-sm text-gray-500">
          {count} pending
        </p>
      </div>
      <Badge className={`${priorityColors[priority]} font-medium px-3 py-1`}>
        {priority}
      </Badge>
    </div>
  );
};
