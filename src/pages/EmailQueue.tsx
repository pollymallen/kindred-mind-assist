import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, Send, X, Edit2, Check, Loader2, Info, Tag, Forward, Calendar, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import IntegrationBanner from "@/components/IntegrationBanner";
import EmptyState from "@/components/EmptyState";
import { Email } from "@/data/mockData";
import { getPriorityColor } from "@/lib/helpers";
import { gmailApi, generateDraft, aiApi, actionApi } from "@/services/api";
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

  // Forward action state
  const [forwardRecipient, setForwardRecipient] = useState("");
  const [forwardNote, setForwardNote] = useState("");

  // Fetch emails on mount
  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      setLoading(true);
      console.log('Fetching emails...');
      const response = await gmailApi.getUnreadEmails(50);
      console.log(`Fetched ${response.emails.length} emails`);

      // Get user's labels for AI context
      let userLabels: string[] = [];
      try {
        const labelsResponse = await actionApi.getLabels();
        userLabels = labelsResponse.labels
          .filter((l: any) => l.type === 'user') // Only user-created labels
          .map((l: any) => l.name);
      } catch (error) {
        console.error('Failed to fetch labels:', error);
      }

      // Process emails with AI action suggestions
      const processedEmails = await Promise.all(
        response.emails.map(async (email: any) => {
          // Try rule-based classification first for speed
          const ruleResult = classifyByRules({
            from: email.from,
            subject: email.subject,
            snippet: email.snippet
          });

          let recommendation;
          let priority: 'high' | 'medium' | 'low' = 'medium';
          let tone: 'professional' | 'friendly' = 'professional';

          if (ruleResult !== null && !ruleResult.needsReply) {
            // Rule-based: doesn't need action, suggest skip
            recommendation = {
              action: 'skip' as const,
              confidence: ruleResult.confidence,
              reason: ruleResult.reason,
              metadata: null
            };
          } else {
            // Get AI action suggestion
            try {
              console.log('Getting AI action suggestion for:', email.from);
              const actionSuggestion = await actionApi.suggestAction({
                from: email.from,
                subject: email.subject,
                snippet: email.snippet,
                userLabels
              });

              recommendation = actionSuggestion;
              priority = actionSuggestion.priority || 'medium';

              // Get tone from metadata if it's a reply action
              if (actionSuggestion.action === 'reply' && actionSuggestion.metadata?.tone) {
                tone = actionSuggestion.metadata.tone;
              }
            } catch (error) {
              console.error('AI action suggestion failed:', error);
              // Fallback to reply
              recommendation = {
                action: 'reply' as const,
                confidence: 'low' as const,
                reason: 'AI unavailable - defaulting to reply',
                metadata: null
              };
            }
          }

          // Generate draft if action is reply
          let draft = null;
          if (recommendation.action === 'reply') {
            try {
              console.log('Generating draft for:', email.from);
              draft = await generateDraft({
                from: email.from,
                subject: email.subject,
                snippet: email.snippet,
                tone
              });
            } catch (error) {
              console.error('Draft generation failed:', error);
            }
          }

          return {
            id: email.id,
            threadId: email.threadId,
            from: email.from,
            subject: email.subject,
            snippet: email.snippet,
            receivedAt: new Date(parseInt(email.internalDate)).toLocaleDateString(),
            draft,
            priority,
            tone,
            recommendation
          };
        })
      );

      // Filter out emails with 'skip' action (no action needed)
      const emailsNeedingAction = processedEmails.filter(
        email => email.recommendation?.action !== 'skip'
      );

      console.log('Action suggestions:', processedEmails.map(e => ({
        from: e.from,
        subject: e.subject.substring(0, 50),
        action: e.recommendation?.action,
        confidence: e.recommendation?.confidence,
        reason: e.recommendation?.reason
      })));

      setEmails(emailsNeedingAction);

      // Show toast if we filtered out emails
      const filteredCount = processedEmails.length - emailsNeedingAction.length;
      if (filteredCount > 0) {
        toast({
          title: "Emails filtered",
          description: `${filteredCount} emails skipped (no action needed).`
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

  const handleExecuteAction = async (email: Email, action?: string, metadata?: any) => {
    try {
      setSendingId(email.id);

      const actionToExecute = action || email.recommendation?.action || 'reply';

      // Build metadata based on action type
      let actionMetadata = metadata;
      if (!actionMetadata) {
        if (actionToExecute === 'reply') {
          actionMetadata = {
            draft: email.draft || '',
            tone: email.tone
          };
        } else if (actionToExecute === 'forward') {
          if (!forwardRecipient) {
            throw new Error('Please enter a recipient email address');
          }
          actionMetadata = {
            to: [forwardRecipient],
            note: forwardNote
          };
        } else if (actionToExecute === 'label') {
          const labels = email.recommendation?.suggestedLabels || [];
          if (labels.length === 0) {
            throw new Error('No labels to apply');
          }
          actionMetadata = {
            labels,
            removeFromInbox: true
          };
        }
      }

      // Execute action with audit trail
      const result = await actionApi.executeAction({
        emailId: email.id,
        emailThreadId: email.threadId,
        emailFrom: email.from,
        emailSubject: email.subject,
        emailSnippet: email.snippet,
        action: actionToExecute,
        metadata: actionMetadata,
        aiRecommendation: email.recommendation
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      // Mark as read
      await gmailApi.markAsRead(email.id);

      // Success messages based on action
      const successMessages: Record<string, string> = {
        reply: `Reply sent to ${email.from}`,
        forward: `Email forwarded to ${forwardRecipient}`,
        label: `Labels applied: ${(actionMetadata?.labels || []).join(', ')}`,
        calendar: 'Event details saved (Calendar integration coming soon)',
        task: 'Task details saved (Task manager integration coming soon)'
      };

      toast({
        title: actionToExecute === 'reply' ? "Email sent! ✅" : "Action completed! ✅",
        description: successMessages[actionToExecute] || 'Action completed'
      });

      // Clear forward state
      setForwardRecipient('');
      setForwardNote('');

      // Remove from queue
      setEmails(emails.filter(e => e.id !== email.id));
    } catch (error: any) {
      console.error('Failed to execute action:', error);
      toast({
        title: "Action failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSendingId(null);
    }
  };

  const handleSkip = async (id: string) => {
    try {
      const email = emails.find(e => e.id === id);
      if (!email) return;

      // Execute skip action with audit trail
      const result = await actionApi.executeAction({
        emailId: email.id,
        emailThreadId: email.threadId,
        emailFrom: email.from,
        emailSubject: email.subject,
        emailSnippet: email.snippet,
        action: 'skip',
        metadata: null,
        aiRecommendation: email.recommendation
      });

      if (!result.success) {
        throw new Error(result.message);
      }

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

  const getActionButtonConfig = (action: string) => {
    switch (action) {
      case 'reply':
        return { icon: Send, label: 'Send Reply', variant: 'default' as const };
      case 'forward':
        return { icon: Forward, label: 'Forward', variant: 'secondary' as const };
      case 'label':
        return { icon: Tag, label: 'Apply Labels', variant: 'secondary' as const };
      case 'calendar':
        return { icon: Calendar, label: 'Add to Calendar', variant: 'secondary' as const };
      case 'task':
        return { icon: CheckSquare, label: 'Create Task', variant: 'secondary' as const };
      default:
        return { icon: Send, label: 'Take Action', variant: 'default' as const };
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

                  {/* AI Action Recommendation */}
                  {email.recommendation && (
                    <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">
                            AI Suggests:
                          </span>
                          <Badge variant="outline" className="capitalize">
                            {email.recommendation.action}
                          </Badge>
                          <Badge
                            variant={
                              email.recommendation.confidence === 'high' ? 'default' :
                              email.recommendation.confidence === 'medium' ? 'secondary' :
                              'outline'
                            }
                            className="text-xs"
                          >
                            {email.recommendation.confidence} confidence
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {email.recommendation.reason}
                      </p>
                      {email.recommendation.suggestedLabels && email.recommendation.suggestedLabels.length > 0 && (
                        <div className="flex items-center gap-1 mt-2 flex-wrap">
                          <span className="text-xs text-muted-foreground">Suggested labels:</span>
                          {email.recommendation.suggestedLabels.map((label: string) => (
                            <Badge key={label} variant="outline" className="text-xs">
                              {label}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Content based on action type */}
                <div className="p-6">
                  {email.recommendation?.action === 'reply' && email.draft && (
                    <>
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
                        <div className="space-y-3 mb-4">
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
                    </>
                  )}

                  {email.recommendation?.action === 'forward' && (
                    <div className="mb-4 space-y-3">
                      <h3 className="font-semibold text-foreground">Forward Email</h3>
                      <div className="space-y-2">
                        <div>
                          <label className="text-sm text-muted-foreground">To (email address)</label>
                          <Input
                            type="email"
                            placeholder="recipient@example.com"
                            value={forwardRecipient}
                            onChange={(e) => setForwardRecipient(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm text-muted-foreground">Add note (optional)</label>
                          <Textarea
                            placeholder="FYI - thought this might be relevant..."
                            value={forwardNote}
                            onChange={(e) => setForwardNote(e.target.value)}
                            className="mt-1 min-h-[80px]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {email.recommendation?.action === 'label' && (
                    <div className="mb-4 p-4 bg-secondary-light border border-secondary rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Apply Labels & Archive</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        This email will be labeled and removed from your inbox.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {email.recommendation.suggestedLabels?.map((label: string) => (
                          <Badge key={label} variant="default">
                            <Tag className="h-3 w-3 mr-1" />
                            {label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {email.recommendation?.action === 'calendar' && (
                    <div className="mb-4 p-4 bg-secondary-light border border-secondary rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">
                        <Calendar className="h-4 w-4 inline mr-2" />
                        Calendar Event
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        This appears to be a meeting or event invitation.
                      </p>
                      {email.recommendation.metadata && typeof email.recommendation.metadata === 'object' && 'title' in email.recommendation.metadata && (
                        <div className="space-y-1 text-sm">
                          <p><strong>Title:</strong> {email.recommendation.metadata.title as string}</p>
                          {'startTime' in email.recommendation.metadata && <p><strong>Start:</strong> {email.recommendation.metadata.startTime as string}</p>}
                          {'location' in email.recommendation.metadata && <p><strong>Location:</strong> {email.recommendation.metadata.location as string}</p>}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-3 italic">
                        Note: Google Calendar integration coming soon. This will save the event details.
                      </p>
                    </div>
                  )}

                  {email.recommendation?.action === 'task' && (
                    <div className="mb-4 p-4 bg-secondary-light border border-secondary rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">
                        <CheckSquare className="h-4 w-4 inline mr-2" />
                        Create Task
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        This email contains action items that should be tracked.
                      </p>
                      {email.recommendation.metadata && typeof email.recommendation.metadata === 'object' && 'title' in email.recommendation.metadata && (
                        <div className="space-y-1 text-sm">
                          <p><strong>Task:</strong> {email.recommendation.metadata.title as string}</p>
                          {'description' in email.recommendation.metadata && <p className="text-muted-foreground">{email.recommendation.metadata.description as string}</p>}
                          {'dueDate' in email.recommendation.metadata && <p><strong>Due:</strong> {email.recommendation.metadata.dueDate as string}</p>}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-3 italic">
                        Note: Task manager integration (Asana, Todoist) coming soon. This will save the task details.
                      </p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-4">
                    {email.recommendation && (() => {
                      const config = getActionButtonConfig(email.recommendation.action);
                      const Icon = config.icon;
                      return (
                        <Button
                          className="flex-1"
                          variant={config.variant}
                          onClick={() => handleExecuteAction(email)}
                          disabled={sendingId === email.id || editingId === email.id}
                        >
                          {sendingId === email.id ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <Icon className="h-4 w-4 mr-2" />
                              {config.label}
                            </>
                          )}
                        </Button>
                      );
                    })()}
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
