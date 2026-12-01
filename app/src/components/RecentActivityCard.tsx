// components/RecentActivityCard.tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface ActivityItem {
  type: string;
  message: string;
  time: string;
  icon: string;
}

interface RecentActivityCardProps {
  activities?: ActivityItem[];
}

const defaultActivities: ActivityItem[] = [
  {
    type: "user",
    message: "New user registered: TechCorp Solutions",
    time: "5 minutes ago",
    icon: "/assets/images/usericon.png"
  },
  {
    type: "product",
    message: "Product request submitted by Innovate Inc",
    time: "15 minutes ago",
    icon: "/assets/images/chat.png"
  },
  {
    type: "approval",
    message: "Brand store approved for StartupXYZ",
    time: "1 hour ago",
    icon: "/assets/images/brand.png"
  },
  {
    type: "orders",
    message: "45 new orders placed across all stores",
    time: "2 hours ago",
    icon: "/assets/images/cart.png"
  },
  {
    type: "blog",
    message: 'New blog post published: "Corporate Gifting Trends 2025"',
    time: "4 hours ago",
    icon: "/assets/images/document.png"
  }
];

export const RecentActivityCard: React.FC<RecentActivityCardProps> = ({
  activities = defaultActivities
}) => {
  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                <img 
                  src={activity.icon} 
                  alt="" 
                  className="w-5 h-5"
                />
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-600 text-base leading-none mb-1">
                  {activity.message}
                </p>
                <p className="text-xs text-gray-500">
                  {activity.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
