import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState = ({
  icon: Icon,
  title,
  message,
  actionLabel = "Back to Dashboard",
  onAction
}: EmptyStateProps) => {
  return (
    <Card className="p-12 text-center">
      <div className="flex flex-col items-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-success-light flex items-center justify-center">
          <Icon className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-2xl font-semibold text-foreground">
          {title}
        </h2>
        <p className="text-muted-foreground">
          {message}
        </p>
        {onAction && (
          <Button onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
};

export default EmptyState;
