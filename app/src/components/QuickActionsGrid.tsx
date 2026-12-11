// components/QuickActionsGrid.tsx
import { Package, Store, Users, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { QuickActionCard } from './QuickActionCard';
import quickAction from "../assets/images/quick_action.svg"

interface QuickAction {
  title: string;
  description: string;
  icon: any;
  color: string;
  iconColor: string;
  descriptionColor: string;
  onClick?: () => void;
}

interface QuickActionsGridProps {
  actions?: QuickAction[];
}

const defaultActions: QuickAction[] = [
  {
    title: "Add New Product",
    description: "Create a new product listing",
    icon: Package,
    color: "bg-blue-50 border-blue-200",
    iconColor: "text-blue-600",
    descriptionColor: "text-blue-600"
  },
  {
    title: "Review Brand Store Requests",
    description: "Approve pending brand store requests",
    icon: Store,
    color: "bg-green-50 border-green-200",
    iconColor: "text-green-700",
    descriptionColor: "text-green-700"
  },
  {
    title: "Manage Users",
    description: "View and manage platform users",
    icon: Users,
    color: "bg-purple-50 border-purple-200",
    iconColor: "text-purple-600",
    descriptionColor: "text-purple-600"
  },
  {
    title: "Create Content",
    description: "Add blog posts or case studies",
    icon: FileText,
    color: "bg-orange-50 border-orange-200",
    iconColor: "text-orange-700",
    descriptionColor: "text-orange-700"
  }
];

export const QuickActionsGrid: React.FC<QuickActionsGridProps> = ({
  actions = defaultActions
}) => {
  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-xl flex items-center font-semibold">
           <img src={quickAction} className="w-6 h-6 mr-2 dark:invert" alt="" aria-hidden="true" />
            Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {actions.map((action, index) => (
            <QuickActionCard
              key={index}
              title={action.title}
              description={action.description}
              icon={action.icon}
              color={action.color}
              iconColor={action.iconColor}
              descriptionColor={action.descriptionColor}
              onClick={action.onClick}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
