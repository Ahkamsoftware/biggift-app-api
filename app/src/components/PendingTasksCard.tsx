// components/PendingTasksCard.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PendingTaskItem } from './PendingTaskItem';
import pendingTask from "../assets/images/pending_task.svg"

interface PendingTask {
  title: string;
  count: number;
  priority: 'high' | 'medium' | 'low';
}

interface PendingTasksCardProps {
  tasks?: PendingTask[];
}

const defaultTasks: PendingTask[] = [
  {
    title: "Brand Store Requests",
    count: 8,
    priority: "high"
  },
  {
    title: "Product Approvals",
    count: 12,
    priority: "medium"
  },
  {
    title: "User Inquiries",
    count: 5,
    priority: "low"
  },
  {
    title: "Content Review",
    count: 3,
    priority: "medium"
  }
];

export const PendingTasksCard: React.FC<PendingTasksCardProps> = ({
  tasks = defaultTasks
}) => {
  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-xl flex items-center font-semibold">
          <img src={pendingTask} className="w-6 h-6 mr-2 dark:invert" alt="" aria-hidden="true" />
          Pending Tasks
        </CardTitle>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <EmptyState
            size="sm"
            mood="happy"
            title="All caught up!"
            description="No pending tasks right now. BIGGY will flag anything that needs you."
          />
        ) : (
          <div className="space-y-3">
            {tasks.map((task, index) => (
              <PendingTaskItem
                key={index}
                title={task.title}
                count={task.count}
                priority={task.priority}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
