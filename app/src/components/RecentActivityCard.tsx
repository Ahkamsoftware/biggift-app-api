// components/RecentActivityCard.tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/feedback/EmptyState';

export interface ActivityItem {
  type: string;
  message: string;
  time: string;
  icon: string;
}

interface RecentActivityCardProps {
  activities?: ActivityItem[];
  isLoading?: boolean;
}

export const RecentActivityCard: React.FC<RecentActivityCardProps> = ({
  activities = [],
  isLoading = false,
}) => {
  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <ul className="space-y-4" aria-busy="true" aria-label="Loading recent activity">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 animate-pulse motion-reduce:animate-none flex-shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3.5 w-4/5 rounded bg-gray-100 animate-pulse motion-reduce:animate-none" />
                  <div className="h-3 w-1/4 rounded bg-gray-100 animate-pulse motion-reduce:animate-none" />
                </div>
              </li>
            ))}
          </ul>
        ) : activities.length === 0 ? (
          <EmptyState
            size="sm"
            title="No recent activity"
            description="New clients, orders, products and setting changes will show up here."
          />
        ) : (
          <ul className="space-y-4">
            {activities.map((activity, index) => (
              <li key={index} className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <img src={activity.icon} alt="" aria-hidden="true" className="w-5 h-5 dark:invert" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <p className="font-semibold text-gray-800 text-sm sm:text-base leading-snug break-words">
                    {activity.message}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">{activity.time}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
