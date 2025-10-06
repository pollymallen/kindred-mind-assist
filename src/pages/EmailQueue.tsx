import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, Send, X, Edit2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import IntegrationBanner from "@/components/IntegrationBanner";
import { mockEmails, Email } from "@/data/mockData";

const EmailQueue = () => {
  const navigate = useNavigate();
  const [emails, setEmails] = useState<Email[]>(mockEmails);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editedDraft, setEditedDraft] = useState("");

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-destructive text-destructive-foreground';
      case 'medium': return 'bg-warning text-warning-foreground';
      case 'low': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const handleEdit = (id: number, draft: string) => {
    setEditingId(id);
    setEditedDraft(draft);
  };

  const handleSaveEdit = (id: number) => {
    setEmails(emails.map(email =>
      email.id === id ? { ...email, draft: editedDraft } : email
    ));
    setEditingId(null);
    setEditedDraft("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditedDraft("");
  };

  const handleSend = (id: number, subject: string) => {
    alert(`✅ Email sent: "${subject}"\n\n(In production, this would send the email via your connected email service)`);
    setEmails(emails.filter(email => email.id !== id));
  };

  const handleSkip = (id: number) => {
    setEmails(emails.filter(email => email.id !== id));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Email Draft Queue
            </h1>
            <p className="text-muted-foreground">
              {emails.length} {emails.length === 1 ? 'draft' : 'drafts'} ready for review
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

        <IntegrationBanner type="email" />

        {/* Email Cards */}
        {emails.length > 0 ? (
          <div className="space-y-6">
            {emails.map(email => (
              <Card key={email.id} className="overflow-hidden">
                {/* Original Email */}
                <div className="bg-muted p-6 border-b border-border">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">From</p>
                      <p className="font-semibold text-foreground">{email.from}</p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <Badge className={getPriorityColor(email.priority)}>
                        {email.priority}
                      </Badge>
                      <span className="text-sm text-muted-foreground">{email.receivedAt}</span>
                    </div>
                  </div>
                  <p className="font-semibold text-foreground mb-2">{email.subject}</p>
                  <p className="text-sm text-muted-foreground">{email.snippet}</p>
                </div>

                {/* AI Draft */}
                <div className="p-6">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-foreground flex items-center gap-2">
                      AI Draft Reply
                      {email.tone && (
                        <Badge variant="outline" className="text-xs">
                          {email.tone}
                        </Badge>
                      )}
                    </h3>
                    {editingId !== email.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(email.id, email.draft || "")}
                      >
                        <Edit2 className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                    )}
                  </div>

                  {editingId === email.id ? (
                    <div className="space-y-3">
                      <Textarea
                        value={editedDraft}
                        onChange={(e) => setEditedDraft(e.target.value)}
                        className="min-h-[150px] resize-y"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSaveEdit(email.id)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancelEdit}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-secondary-light border border-secondary rounded-lg p-4 mb-4">
                      <p className="text-foreground whitespace-pre-wrap">{email.draft}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 mt-4">
                    <Button
                      className="flex-1 bg-success hover:bg-success/90 text-success-foreground"
                      onClick={() => handleSend(email.id, email.subject)}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send Email
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleSkip(email.id)}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Skip
                    </Button>
                  </div>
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
                All caught up! 🎉
              </h2>
              <p className="text-muted-foreground">
                You've reviewed all your email drafts. Great work!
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

export default EmailQueue;
