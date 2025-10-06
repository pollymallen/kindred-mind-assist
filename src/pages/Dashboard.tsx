import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, CheckCircle2, Mail, Calendar, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import IntegrationBanner from "@/components/IntegrationBanner";
import { mockTasks, mockSchedule, mockEmails, mockCalendarInvites } from "@/data/mockData";

const Dashboard = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(mockTasks);

  const toggleTask = (id: number) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-destructive text-destructive-foreground';
      case 'medium': return 'bg-warning text-warning-foreground';
      case 'low': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getScheduleColor = (type: string) => {
    switch (type) {
      case 'focus': return 'border-l-primary bg-primary-light';
      case 'meeting': return 'border-l-secondary bg-secondary-light';
      case 'break': return 'border-l-success bg-success-light';
      default: return 'border-l-muted bg-muted';
    }
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const priorityEmails = mockEmails.filter(e => e.priority === 'high').slice(0, 3);
  const pendingInvites = mockCalendarInvites.slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Your Dashboard
            </h1>
            <p className="text-muted-foreground">{currentDate}</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/settings")}
          >
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        <IntegrationBanner type="general" />

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Top Priority Tasks */}
          <Card className="lg:col-span-2 p-6">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              Top Priority Tasks
            </h2>
            <div className="space-y-3">
              {tasks.slice(0, 5).map(task => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors"
                >
                  <Checkbox
                    checked={task.completed}
                    onCheckedChange={() => toggleTask(task.id)}
                  />
                  <div className="flex-1">
                    <p className={`font-medium ${task.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                      {task.title}
                    </p>
                    <p className="text-sm text-muted-foreground">{task.dueDate}</p>
                  </div>
                  <Badge className={getPriorityColor(task.priority)}>
                    {task.priority}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* Today's Schedule */}
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Today's Schedule</h2>
            <div className="space-y-3">
              {mockSchedule.map((item, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border-l-4 ${getScheduleColor(item.type)}`}
                >
                  <p className="font-semibold text-sm text-foreground">{item.time}</p>
                  <p className="text-sm text-foreground">{item.event}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Priority Emails Section */}
        <Card className="p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Mail className="h-6 w-6 text-secondary" />
              Priority Emails
            </h2>
            <Button
              variant="link"
              className="text-secondary"
              onClick={() => navigate("/emails")}
            >
              View All Drafts <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-3">
            {priorityEmails.map(email => (
              <div
                key={email.id}
                className="p-4 rounded-lg border border-border hover:border-secondary transition-colors cursor-pointer"
                onClick={() => navigate("/emails")}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-foreground">{email.from}</p>
                    <p className="text-sm text-muted-foreground">{email.subject}</p>
                  </div>
                  <Badge className="bg-success-light text-success border-success">
                    Draft Ready
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{email.snippet}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Pending Calendar Invites */}
        <Card className="p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Calendar className="h-6 w-6 text-primary" />
              Pending Calendar Invites
            </h2>
            <Button
              variant="link"
              className="text-primary"
              onClick={() => navigate("/calendar")}
            >
              Manage All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-3">
            {pendingInvites.map(invite => (
              <div
                key={invite.id}
                className="p-4 rounded-lg border border-border hover:border-primary transition-colors cursor-pointer"
                onClick={() => navigate("/calendar")}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-foreground">{invite.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {invite.organizer} • {invite.date} at {invite.time}
                    </p>
                  </div>
                  <Badge className={
                    invite.recommendation === 'accept' ? 'bg-success-light text-success border-success' :
                    invite.recommendation === 'decline' ? 'bg-destructive-light text-destructive border-destructive' :
                    'bg-warning-light text-warning border-warning'
                  }>
                    AI: {invite.recommendation === 'accept' ? '✓ Accept' : invite.recommendation === 'decline' ? '✗ Decline' : '↔ Propose'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            size="lg"
            className="w-full bg-success hover:bg-success/90 text-success-foreground h-16 text-lg"
            onClick={() => navigate("/emails")}
          >
            <Mail className="mr-2 h-5 w-5" />
            Review Email Drafts
          </Button>
          <Button
            size="lg"
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-16 text-lg"
            onClick={() => navigate("/calendar")}
          >
            <Calendar className="mr-2 h-5 w-5" />
            Manage Calendar Invites
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
