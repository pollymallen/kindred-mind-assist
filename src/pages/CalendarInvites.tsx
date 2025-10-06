import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, Check, X, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import IntegrationBanner from "@/components/IntegrationBanner";
import { mockCalendarInvites, CalendarInvite } from "@/data/mockData";

const CalendarInvites = () => {
  const navigate = useNavigate();
  const [invites, setInvites] = useState<CalendarInvite[]>(mockCalendarInvites);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const getRecommendationIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'accept': return <Check className="h-5 w-5" />;
      case 'decline': return <X className="h-5 w-5" />;
      case 'propose': return <Clock className="h-5 w-5" />;
      default: return null;
    }
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'accept': return 'border-l-success bg-success-light';
      case 'decline': return 'border-l-destructive bg-destructive-light';
      case 'propose': return 'border-l-warning bg-warning-light';
      default: return 'border-l-muted bg-muted';
    }
  };

  const getRecommendationText = (recommendation: string) => {
    switch (recommendation) {
      case 'accept': return 'Recommend: Accept ✓';
      case 'decline': return 'Recommend: Decline ✗';
      case 'propose': return 'Recommend: Propose Alternative ↔';
      default: return '';
    }
  };

  const handleAccept = (id: number, title: string) => {
    alert(`✅ Accepted: "${title}"

(In production, this would accept the invite via your connected calendar)`);
    setInvites(invites.filter(invite => invite.id !== id));
  };

  const handleDecline = (id: number, title: string, message: string | null) => {
    const msg = message ? `

Decline message: "${message}"` : '';
    alert(`❌ Declined: "${title}"${msg}

(In production, this would decline the invite via your connected calendar)`);
    setInvites(invites.filter(invite => invite.id !== id));
  };

  const handlePropose = (id: number, title: string, time: string) => {
    alert(`📅 Proposed alternative: "${title}"
Suggested time: ${time}

(In production, this would send a proposal via your connected calendar)`);
    setInvites(invites.filter(invite => invite.id !== id));
  };

  const toggleExpanded = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Calendar Invites
            </h1>
            <p className="text-muted-foreground">
              {invites.length} pending {invites.length === 1 ? 'invite' : 'invites'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/settings")}
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <IntegrationBanner type="calendar" />

        {/* Invite Cards */}
        {invites.length > 0 ? (
          <div className="space-y-6">
            {invites.map(invite => (
              <Card key={invite.id} className="overflow-hidden">
                {/* Meeting Details */}
                <div className="p-6 border-b border-border">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-semibold text-foreground">
                      {invite.title}
                    </h3>
                    {invite.conflict && (
                      <Badge className="bg-destructive text-destructive-foreground">
                        Conflict
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground mb-1">Organizer: {invite.organizer}</p>
                  <p className="text-muted-foreground">
                    {invite.date} • {invite.time}
                  </p>
                </div>

                {/* AI Recommendation */}
                <div className={`p-6 border-l-4 ${getRecommendationColor(invite.recommendation)}`}>
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      invite.recommendation === 'accept' ? 'bg-success text-success-foreground' :
                      invite.recommendation === 'decline' ? 'bg-destructive text-destructive-foreground' :
                      'bg-warning text-warning-foreground'
                    }`}>
                      {getRecommendationIcon(invite.recommendation)}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground mb-1">
                        {getRecommendationText(invite.recommendation)}
                      </p>
                      <p className="text-sm text-muted-foreground">{invite.reason}</p>
                    </div>
                  </div>

                  {/* Primary Action */}
                  {invite.recommendation === 'accept' && (
                    <Button
                      className="w-full bg-success hover:bg-success/90 text-success-foreground"
                      onClick={() => handleAccept(invite.id, invite.title)}
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Accept Invite
                    </Button>
                  )}

                  {invite.recommendation === 'decline' && (
                    <Button
                      className="w-full bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                      onClick={() => handleDecline(invite.id, invite.title, invite.declineMessage)}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Decline with Message
                    </Button>
                  )}

                  {invite.recommendation === 'propose' && invite.suggestedTimes && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground mb-2">
                        Suggested alternative times:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {invite.suggestedTimes.map((time, idx) => (
                          <Button
                            key={idx}
                            variant="outline"
                            className="border-warning hover:bg-warning-light"
                            onClick={() => handlePropose(invite.id, invite.title, time)}
                          >
                            {time}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Other Options Toggle */}
                  <Button
                    variant="ghost"
                    className="w-full mt-3"
                    onClick={() => toggleExpanded(invite.id)}
                  >
                    Other Options
                    {expandedId === invite.id ? (
                      <ChevronUp className="ml-2 h-4 w-4" />
                    ) : (
                      <ChevronDown className="ml-2 h-4 w-4" />
                    )}
                  </Button>

                  {/* Expanded Options */}
                  {expandedId === invite.id && (
                    <div className="mt-4 pt-4 border-t border-border space-y-3">
                      {invite.declineMessage && (
                        <div className="p-3 bg-background rounded-lg border border-border">
                          <p className="text-sm font-medium text-foreground mb-1">
                            Pre-written decline message:
                          </p>
                          <p className="text-sm text-muted-foreground italic">
                            "{invite.declineMessage}"
                          </p>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {invite.recommendation !== 'accept' && (
                          <Button
                            variant="outline"
                            className="flex-1 border-success hover:bg-success-light"
                            onClick={() => handleAccept(invite.id, invite.title)}
                          >
                            <Check className="h-4 w-4 mr-2" />
                            Accept
                          </Button>
                        )}
                        {invite.recommendation !== 'decline' && (
                          <Button
                            variant="outline"
                            className="flex-1 border-destructive hover:bg-destructive-light"
                            onClick={() => handleDecline(invite.id, invite.title, invite.declineMessage)}
                          >
                            <X className="h-4 w-4 mr-2" />
                            Decline
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-success-light flex items-center justify-center">
                <Check className="w-8 h-8 text-success" />
              </div>
              <h2 className="text-2xl font-semibold text-foreground">
                All invites handled! 🎉
              </h2>
              <p className="text-muted-foreground">
                You've managed all your pending calendar invites.
              </p>
              <Button onClick={() => navigate("/dashboard")}>
                Back to Dashboard
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default CalendarInvites;
