import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Mail, Calendar, CheckSquare, Info, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

type ServiceName = "Email" | "Calendar" | "Tasks";

const Settings = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [connections, setConnections] = useState<Record<ServiceName, boolean>>({
    Email: false,
    Calendar: false,
    Tasks: false,
  });
  const [businessContext, setBusinessContext] = useState("");
  const [folderMappings, setFolderMappings] = useState({
    waitingResponse: "Waiting Response",
    toRespond: "To Respond",
    toReview: "To Review"
  });
  const [isEditingFolders, setIsEditingFolders] = useState(false);
  const [tempFolderMappings, setTempFolderMappings] = useState(folderMappings);

  // Check integration status on mount and handle OAuth callback
  useEffect(() => {
    const checkIntegrationStatus = async () => {
      try {
        const status = await api.auth.getIntegrationStatus();
        setConnections({
          Email: status.gmail || false,
          Calendar: status.calendar || false,
          Tasks: status.asana || false,
        });
      } catch (error) {
        console.error('Failed to check integration status:', error);
      }
    };

    checkIntegrationStatus();

    // Handle OAuth callback
    const gmailStatus = searchParams.get('gmail');
    const errorStatus = searchParams.get('error');

    if (gmailStatus === 'connected') {
      toast({
        title: "Connected!",
        description: "Successfully connected your Gmail account.",
      });
      checkIntegrationStatus(); // Refresh status
      // Clean up URL
      window.history.replaceState({}, '', '/settings');
    } else if (errorStatus === 'gmail_failed') {
      toast({
        title: "Connection Failed",
        description: "Failed to connect your Gmail account. Please try again.",
        variant: "destructive",
      });
      // Clean up URL
      window.history.replaceState({}, '', '/settings');
    }
  }, [searchParams, toast]);

  const handleConnect = (service: ServiceName) => {
    if (service === 'Email') {
      // Initiate Gmail integration OAuth flow
      api.auth.connectGmail();
    } else {
      // Other services not yet implemented
      toast({
        title: "Coming Soon",
        description: `${service} integration is not yet available.`,
      });
    }
  };

  const handleDisconnect = async (service: ServiceName) => {
    if (service === 'Email') {
      try {
        await api.auth.disconnectIntegration('google_gmail');
        setConnections(prev => ({ ...prev, Email: false }));
        toast({
          title: "Disconnected",
          description: "Successfully disconnected your Gmail account.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to disconnect. Please try again.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Coming Soon",
        description: `${service} integration is not yet available.`,
      });
    }
  };

  const handleSaveContext = () => {
    alert(`✅ Business context saved!\n\n(In production, this would save your preferences to help the AI make better recommendations)`);
  };

  const handleEditFolders = () => {
    setTempFolderMappings(folderMappings);
    setIsEditingFolders(true);
  };

  const handleSaveFolderMappings = () => {
    setFolderMappings(tempFolderMappings);
    setIsEditingFolders(false);
    alert(`✅ Email folder mappings saved!\n\n(In production, this would save your custom folder names)`);
  };

  const handleCancelFolderEdit = () => {
    setTempFolderMappings(folderMappings);
    setIsEditingFolders(false);
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      navigate("/login");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Settings
            </h1>
            <p className="text-muted-foreground">
              Manage your integrations and preferences
            </p>
          </div>
        </div>

        {/* Integrations */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            Integrations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Email */}
            <Card className="p-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-secondary-light flex items-center justify-center">
                  <Mail className="w-8 h-8 text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Email</h3>
                  <p className="text-sm text-muted-foreground">
                    {connections.Email ? "Connected" : "Not connected"}
                  </p>
                </div>
                <Button
                  variant={connections.Email ? "outline" : "default"}
                  className={!connections.Email ? "bg-secondary hover:bg-secondary/90" : ""}
                  onClick={() => connections.Email ? handleDisconnect("Email") : handleConnect("Email")}
                >
                  {connections.Email ? "Disconnect" : "Connect"}
                </Button>
              </div>
            </Card>

            {/* Calendar */}
            <Card className="p-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-primary-light flex items-center justify-center">
                  <Calendar className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Calendar</h3>
                  <p className="text-sm text-muted-foreground">
                    {connections.Calendar ? "Connected" : "Not connected"}
                  </p>
                </div>
                <Button
                  variant={connections.Calendar ? "outline" : "default"}
                  className={!connections.Calendar ? "bg-primary hover:bg-primary/90" : ""}
                  onClick={() => connections.Calendar ? handleDisconnect("Calendar") : handleConnect("Calendar")}
                >
                  {connections.Calendar ? "Disconnect" : "Connect"}
                </Button>
              </div>
            </Card>

            {/* Tasks */}
            <Card className="p-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-success-light flex items-center justify-center">
                  <CheckSquare className="w-8 h-8 text-success" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Task Manager</h3>
                  <p className="text-sm text-muted-foreground">
                    {connections.Tasks ? "Connected" : "Not connected"}
                  </p>
                </div>
                <Button
                  variant={connections.Tasks ? "outline" : "default"}
                  className={!connections.Tasks ? "bg-success hover:bg-success/90" : ""}
                  onClick={() => connections.Tasks ? handleDisconnect("Tasks") : handleConnect("Tasks")}
                >
                  {connections.Tasks ? "Disconnect" : "Connect"}
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Business Context */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-foreground mb-2">
            Business Context & Communication Preferences
          </h2>
          <p className="text-muted-foreground mb-4">
            <strong>What should your AI assistant know about how you work?</strong>
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Textarea */}
            <div className="lg:col-span-2">
              <Textarea
                value={businessContext}
                onChange={(e) => setBusinessContext(e.target.value)}
                placeholder="Tell your AI assistant about your work style, priorities, and preferences..."
                className="min-h-96 resize-y"
              />
              <Button
                className="mt-4 bg-primary hover:bg-primary/90"
                onClick={handleSaveContext}
              >
                Save Preferences
              </Button>
            </div>

            {/* Prompts */}
            <Card className="p-6 bg-secondary-light border-secondary">
              <h3 className="font-semibold text-foreground mb-3">
                Starter Prompts
              </h3>
              <div className="space-y-3 text-sm text-foreground">
                <p>
                  <strong>Redirects:</strong> "For X topics, redirect to [person/team]"
                </p>
                <p>
                  <strong>Scheduling:</strong> "Best meeting times are... Avoid meetings on..."
                </p>
                <p>
                  <strong>Email sign-off:</strong> "Always use [signature style]"
                </p>
                <p>
                  <strong>Tone & style:</strong> "Keep emails brief and friendly" or "Formal and detailed"
                </p>
                <p className="text-muted-foreground italic">
                  Example: "I'm a startup founder. Keep emails concise. No meetings before 10am or after 4pm on Fridays. Redirect HR questions to Sarah. Always decline cold sales pitches politely."
                </p>
              </div>
            </Card>
          </div>
        </div>

        {/* Email Folder Mapping */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-semibold text-foreground">
              Email Folder Mapping
            </h2>
            {!isEditingFolders && (
              <Button
                variant="outline"
                onClick={handleEditFolders}
              >
                Edit
              </Button>
            )}
          </div>
          <p className="text-muted-foreground mb-4">
            <strong>Customize your email folder names</strong>
          </p>
          
          {!isEditingFolders ? (
            // Read-only view
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-secondary" />
                    <Label className="font-semibold text-foreground">
                      Waiting for Response
                    </Label>
                  </div>
                  <p className="text-lg text-foreground">{folderMappings.waitingResponse}</p>
                  <p className="text-sm text-muted-foreground">
                    Emails you've sent that are awaiting a reply
                  </p>
                </div>
              </Card>

              <Card className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-primary" />
                    <Label className="font-semibold text-foreground">
                      Need to Respond
                    </Label>
                  </div>
                  <p className="text-lg text-foreground">{folderMappings.toRespond}</p>
                  <p className="text-sm text-muted-foreground">
                    Emails requiring your action or reply
                  </p>
                </div>
              </Card>

              <Card className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-accent" />
                    <Label className="font-semibold text-foreground">
                      Need to Review/File
                    </Label>
                  </div>
                  <p className="text-lg text-foreground">{folderMappings.toReview}</p>
                  <p className="text-sm text-muted-foreground">
                    FYI emails or items to file for reference
                  </p>
                </div>
              </Card>
            </div>
          ) : (
            // Edit mode
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-5 h-5 text-secondary" />
                      <Label htmlFor="waitingResponse" className="font-semibold text-foreground">
                        Waiting for Response
                      </Label>
                    </div>
                    <Input
                      id="waitingResponse"
                      value={tempFolderMappings.waitingResponse}
                      onChange={(e) => setTempFolderMappings({ ...tempFolderMappings, waitingResponse: e.target.value })}
                      placeholder="e.g., Waiting Response"
                    />
                    <p className="text-sm text-muted-foreground">
                      Emails you've sent that are awaiting a reply
                    </p>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-5 h-5 text-primary" />
                      <Label htmlFor="toRespond" className="font-semibold text-foreground">
                        Need to Respond
                      </Label>
                    </div>
                    <Input
                      id="toRespond"
                      value={tempFolderMappings.toRespond}
                      onChange={(e) => setTempFolderMappings({ ...tempFolderMappings, toRespond: e.target.value })}
                      placeholder="e.g., To Respond"
                    />
                    <p className="text-sm text-muted-foreground">
                      Emails requiring your action or reply
                    </p>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-5 h-5 text-accent" />
                      <Label htmlFor="toReview" className="font-semibold text-foreground">
                        Need to Review/File
                      </Label>
                    </div>
                    <Input
                      id="toReview"
                      value={tempFolderMappings.toReview}
                      onChange={(e) => setTempFolderMappings({ ...tempFolderMappings, toReview: e.target.value })}
                      placeholder="e.g., To Review"
                    />
                    <p className="text-sm text-muted-foreground">
                      FYI emails or items to file for reference
                    </p>
                  </div>
                </Card>
              </div>
              <div className="flex gap-3 mt-4">
                <Button
                  className="bg-primary hover:bg-primary/90"
                  onClick={handleSaveFolderMappings}
                >
                  Save Folder Mappings
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancelFolderEdit}
                >
                  Cancel
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Storage Info */}
        <Alert className="bg-secondary-light border-secondary mb-8">
          <Info className="h-4 w-4 text-secondary" />
          <AlertDescription className="text-foreground">
            Your settings and business context are stored securely and used only to personalize your AI assistant's recommendations.
          </AlertDescription>
        </Alert>

        {/* Account Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            Account
          </h2>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-foreground mb-1">Sign Out</h3>
                <p className="text-sm text-muted-foreground">
                  Log out of your Kindred Mind Assist account
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Log Out
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
