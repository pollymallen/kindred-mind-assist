import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, Send, X, Edit2, Check, Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import IntegrationBanner from "@/components/IntegrationBanner";
import EmptyState from "@/components/EmptyState";
import { Email } from "@/data/mockData";
import { getPriorityColor } from "@/lib/helpers";
import { gmailApi, generateDraft, aiApi } from "@/services/api";
import { classifyByRules } from "@/services/emailClassifier";
import { useToast } from "@/hooks/use-toast";

const EmailQueue = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedDraft, setEditedDraft] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);

  // Fetch emails on mount
  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      setLoading(true);
      console.log('Fetching emails...');
      const response = await gmailApi.getUnreadEmails(50); // Fetch more since we'll filter
      console.log(`Fetched ${response.emails.length} emails`);

      // Classify and transform emails
      const classifiedEmails = await Promise.all(
        response.emails.map(async (email: any) => {
          // Try rule-based first for speed
          const ruleResult = classifyByRules({
            from: email.from,
            subject: email.subject,
            snippet: email.snippet
          });

          let classification;
          if (ruleResult !== null) {
            // Rule-based classification succeeded
            classification = ruleResult;
          } else {
            // Gray area - use backend AI
            try {
              console.log('Calling AI classification for:', email.from);
              const aiResult = await aiApi.classifyEmail({
                from: email.from,
                subject: email.subject,
                snippet: email.snippet
              });
              classification = {
                needsReply: aiResult.needsReply,
                confidence: aiResult.confidence,
                reason: aiResult.reason,
                method: 'ai' as const
              };

              // Use AI-suggested priority and tone if available
              if (aiResult.priority || aiResult.suggestedTone) {
                classification.priority = aiResult.priority;
                classification.tone = aiResult.suggestedTone;
              }
            } catch (error) {
              console.error('AI classification failed, defaulting to needs reply:', error);
              classification = {
                needsReply: true,
                confidence: 'low' as const,
                reason: 'AI classification unavailable - defaulting to needs reply',
                method: 'ai' as const
              };
            }
          }

          // Only generate draft if email needs reply
          let draft = null;
          if (classification.needsReply) {
            const tone = (classification as any).tone || 'professional';
            console.log('Generating draft for:', email.from);
            draft = await generateDraft({
              from: email.from,
              subject: email.subject,
              snippet: email.snippet,
              tone
            });
          }

          return {
            id: email.id,
            threadId: email.threadId,
            from: email.from,
            subject: email.subject,
            snippet: email.snippet,
            receivedAt: new Date(parseInt(email.internalDate)).toLocaleDateString(),
            draft,
            priority: (classification as any).priority || ('medium' as const),
            tone: (classification as any).tone || ('professional' as const),
            classification
          };
        })
      );

      // Filter to only show emails that need replies
      const emailsNeedingReply = classifiedEmails.filter(
        email => email.classification?.needsReply
      );

      // Log classification results for debugging
      console.log('Classification results:', classifiedEmails.map(e => ({
        from: e.from,
        subject: e.subject.substring(0, 50),
        needsReply: e.classification?.needsReply,
        reason: e.classification?.reason,
        method: e.classification?.method
      })));

      setEmails(emailsNeedingReply);

      // Show toast if we filtered out emails
      const filteredCount = classifiedEmails.length - emailsNeedingReply.length;
      if (filteredCount > 0) {
        toast({
          title: "Emails filtered",
          description: `${filteredCount} emails filtered out (no reply needed). Check console for details.`
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch emails:', error);

      // Check if it's an auth error
      if (error.message?.includes('Unauthorized') || error.message?.includes('401')) {
        toast({
          title: "Authentication required",
          description: "Please reconnect your Gmail account in Settings",
          variant: "destructive",
          action: {
            label: "Go to Settings",
            onClick: () => navigate('/settings')
          }
        });
      } else {
        toast({
          title: "Error fetching emails",
          description: error.message || "Please make sure you're authenticated",
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (id: string, draft: string) => {
    setEditingId(id);
    setEditedDraft(draft);
  };

  const handleSaveEdit = (id: string) => {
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

  const handleSend = async (email: Email) => {
    try {
      setSendingId(email.id);

      await gmailApi.sendEmail(
        email.from,
        `Re: ${email.subject}`,
        email.draft || '',
        email.threadId
      );

      // Mark as read
      await gmailApi.markAsRead(email.id);

      toast({
        title: "Email sent! ✅",
        description: `Reply sent to ${email.from}`
      });

      // Remove from queue
      setEmails(emails.filter(e => e.id !== email.id));
    } catch (error: any) {
      console.error('Failed to send email:', error);
      toast({
        title: "Failed to send email",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSendingId(null);
    }
  };

  const handleSkip = async (id: string) => {
    try {
      // Mark as read
      await gmailApi.markAsRead(id);
      // Remove from queue
      setEmails(emails.filter(email => email.id !== id));

      toast({
        title: "Email skipped",
        description: "Marked as read"
      });
    } catch (error: any) {
      console.error('Failed to skip email:', error);
      toast({
        title: "Failed to skip email",
        description: error.message,
        variant: "destructive"
      });
    }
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

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : emails.length > 0 ? (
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
                  <p className="text-sm text-muted-foreground mb-3">{email.snippet}</p>

                  {/* Classification Info */}
                  {email.classification && (
                    <div className="flex items-start gap-2 mt-3 p-2 bg-background/50 rounded text-xs">
                      <Info className="h-3 w-3 mt-0.5 text-muted-foreground flex-shrink-0" />
                      <div>
                        <span className="text-muted-foreground">
                          {email.classification.reason}
                        </span>
                        <span className="ml-2 text-muted-foreground/70">
                          ({email.classification.confidence} confidence, {email.classification.method})
                        </span>
                      </div>
                    </div>
                  )}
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
                      onClick={() => handleSend(email)}
                      disabled={sendingId === email.id || editingId === email.id}
                    >
                      {sendingId === email.id ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Send Email
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleSkip(email.id)}
                      disabled={sendingId === email.id}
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
          <EmptyState
            icon={Check}
            title="All caught up! 🎉"
            message="You've reviewed all your email drafts. Great work!"
            onAction={() => navigate("/dashboard")}
          />
        )}
      </div>
    </div>
  );
};

export default EmailQueue;
