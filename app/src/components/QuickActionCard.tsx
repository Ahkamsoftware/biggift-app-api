// components/QuickActionCard.tsx
import { LucideIcon } from 'lucide-react';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  iconColor: string;
  descriptionColor: string;
  onClick?: () => void;
}

export const QuickActionCard: React.FC<QuickActionCardProps> = ({
  title,
  description,
  icon: Icon,
  color,
  iconColor,
  descriptionColor,
  onClick
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-xl border-2 border-dashed cursor-pointer hover:shadow-md transition-all ${color}`}
    >
      <div className="flex items-center space-x-3 mb-2">
        <Icon className={`w-6 h-6 ${iconColor}`} />
        <h3 className={`font-semibold text-xl ${iconColor}`}>
          {title}
        </h3>
      </div>
      <p className={`text-sm ml-9 ${descriptionColor}`}>
        {description}
      </p>
    </div>
  );
};
