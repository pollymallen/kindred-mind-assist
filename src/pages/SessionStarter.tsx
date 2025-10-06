import { LayoutDashboard, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";

const SessionStarter = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-3 text-foreground">
          Welcome Back! ✨
        </h1>
        <p className="text-center text-muted-foreground mb-12 text-lg">
          How would you like to start your session today?
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card
            onClick={() => navigate("/dashboard")}
            className="p-8 cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 bg-card border-2 border-border hover:border-primary"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-primary-light flex items-center justify-center">
                <LayoutDashboard className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-semibold text-card-foreground">
                Show My Dashboard
              </h2>
              <p className="text-muted-foreground">
                Get a complete overview of your priorities, tasks, and upcoming events
              </p>
              <span className="text-primary font-medium">View Dashboard →</span>
            </div>
          </Card>

          <Card
            onClick={() => navigate("/emails")}
            className="p-8 cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 bg-card border-2 border-border hover:border-secondary"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-secondary-light flex items-center justify-center">
                <Mail className="w-10 h-10 text-secondary" />
              </div>
              <h2 className="text-2xl font-semibold text-card-foreground">
                Tackle Some Emails
              </h2>
              <p className="text-muted-foreground">
                Jump straight into reviewing and sending your AI-drafted email replies
              </p>
              <span className="text-secondary font-medium">Review Drafts →</span>
            </div>
          </Card>
        </div>

        <p className="text-center text-muted-foreground text-sm">
          💡 Don't worry, you can always switch views once you're in
        </p>
      </div>
    </div>
  );
};

export default SessionStarter;
