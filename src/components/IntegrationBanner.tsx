import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface IntegrationBannerProps {
  type: "email" | "calendar" | "general";
}

const IntegrationBanner = ({ type }: IntegrationBannerProps) => {
  const messages = {
    email: "🔌 Integration Needed: Connect your email account in Settings to start sending real emails",
    calendar: "🔌 Integration Needed: Connect your calendar in Settings to manage real invites",
    general: "🔌 Integration Needed: Connect your external services in Settings to enable full functionality"
  };

  return (
    <Alert className="mb-6 bg-warning-light border-warning">
      <AlertCircle className="h-4 w-4 text-warning" />
      <AlertDescription className="text-warning-foreground font-medium">
        {messages[type]}
      </AlertDescription>
    </Alert>
  );
};

export default IntegrationBanner;
