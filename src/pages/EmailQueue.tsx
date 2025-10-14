import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, RefreshCw, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import IntegrationBanner from "@/components/IntegrationBanner";
import EmptyState from "@/components/EmptyState";
import EmailGridRow from "@/components/EmailGridRow";
import EmailPreviewModal from "@/components/EmailPreviewModal";
import { Email } from "@/data/mockData";
import { gmailApi, generateDraft, actionApi } from "@/services/api";
import { classifyByRules } from "@/services/emailClassifier";
import { useToast } from "@/hooks/use-toast";

const EmailQueue = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);

  // Selection state for bulk operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal state
  const [previewEmail, setPreviewEmail] = useState<Email | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  // Selection handlers
  const handleSelectEmail = (id: string, selected: boolean) => {
    const newSelected = new Set(selectedIds);
    if (selected) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedIds(new Set(emails.map(e => e.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  // Modal handlers
  const handleViewDraft = (email: Email) => {
    setPreviewEmail(email);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setPreviewEmail(null);
  };

  const handleExecuteAction = async (email: Email, editedDraft?: string) => {
    try {
      setSendingId(email.id);

      const actionToExecute = email.recommendation?.action || 'reply';

      // Build metadata based on action type
      let actionMetadata: any = null;
      if (actionToExecute === 'reply') {
        actionMetadata = {
          draft: editedDraft || email.draft || '',
          tone: email.tone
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
        label: `Labels applied: ${(actionMetadata?.labels || []).join(', ')}`,
        delete: 'Email archived',
        skip: 'Email marked as read'
      };

      toast({
        title: actionToExecute === 'reply' ? "Email sent! ✅" : "Action completed! ✅",
        description: successMessages[actionToExecute] || 'Action completed'
      });

      // Close modal if open
      if (isModalOpen) {
        handleCloseModal();
      }

      // Remove from queue
      setEmails(emails.filter(e => e.id !== email.id));

      // Remove from selection if selected
      const newSelected = new Set(selectedIds);
      newSelected.delete(email.id);
      setSelectedIds(newSelected);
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

      // Remove from selection if selected
      const newSelected = new Set(selectedIds);
      newSelected.delete(id);
      setSelectedIds(newSelected);

      // Close modal if this email is being previewed
      if (previewEmail?.id === id) {
        handleCloseModal();
      }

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

  const allSelected = emails.length > 0 && selectedIds.size === emails.length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Email Queue
            </h1>
            <p className="text-muted-foreground">
              {emails.length} {emails.length === 1 ? 'email' : 'emails'} needing action
              {selectedIds.size > 0 && ` • ${selectedIds.size} selected`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchEmails}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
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
          <>
            {/* Grid Container */}
            <div className="border border-border rounded-lg overflow-hidden bg-card">
              {/* Grid Header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-muted/50 border-b border-border font-medium text-sm">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={handleSelectAll}
                  className="shrink-0"
                />
                <div className="w-20 shrink-0">Date</div>
                <div className="w-48 shrink-0">From</div>
                <div className="flex-1">Subject</div>
                <div className="w-48 shrink-0">AI Action</div>
                <div className="w-32 shrink-0"></div>
              </div>

              {/* Email Rows */}
              {emails.map(email => (
                <EmailGridRow
                  key={email.id}
                  email={email}
                  isSelected={selectedIds.has(email.id)}
                  onSelect={handleSelectEmail}
                  onExecuteAction={handleExecuteAction}
                  onSkip={handleSkip}
                  onViewDraft={handleViewDraft}
                  isExecuting={sendingId === email.id}
                />
              ))}
            </div>

            {/* Email Preview Modal */}
            <EmailPreviewModal
              email={previewEmail}
              isOpen={isModalOpen}
              onClose={handleCloseModal}
              onSend={handleExecuteAction}
              onSkip={handleSkip}
              isSending={sendingId === previewEmail?.id}
            />
          </>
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
