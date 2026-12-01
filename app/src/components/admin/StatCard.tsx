// components/admin/StatCard.tsx
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, Clock, Eye, CheckCircle } from 'lucide-react';

interface StatCardProps {
  title: string;
  count: number;
  icon: 'message' | 'clock' | 'eye' | 'check';
  iconBgColor: string;
  iconColor: string;
}

export const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  count, 
  icon, 
  iconBgColor, 
  iconColor 
}) => {
  const getIcon = () => {
    const iconProps = { className: `w-6 h-6 ${iconColor}` };
    switch (icon) {
      case 'message': return <MessageSquare {...iconProps} />;
      case 'clock': return <Clock {...iconProps} />;
      case 'eye': return <Eye {...iconProps} />;
      case 'check': return <CheckCircle {...iconProps} />;
    }
  };

  return (
    <Card className="shadow-sm border-gray-200">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-600 font-medium mb-2">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{count}</p>
          </div>
          <div className={`p-3 rounded-xl ${iconBgColor}`}>
            {getIcon()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
