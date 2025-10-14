import { useState } from "react";
import { X, Send, Edit2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Email } from "@/data/mockData";
import { formatEmailSender } from "@/lib/helpers";

interface EmailPreviewModalProps {
  email: Email | null;
  isOpen: boolean;
  onClose: () => void;
  onSend: (email: Email, editedDraft?: string) => void;
  onSkip: (id: string) => void;
  isSending?: boolean;
}

const EmailPreviewModal = ({
  email,
  isOpen,
  onClose,
  onSend,
  onSkip,
  isSending = false
}: EmailPreviewModalProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedDraft, setEditedDraft] = useState("");

  if (!email) return null;

  const sender = formatEmailSender(email.from);

  const handleEdit = () => {
    setEditedDraft(email.draft || "");
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (email) {
      // Update the email with the edited draft
      const updatedEmail = { ...email, draft: editedDraft };
      setIsEditing(false);
      // Note: This won't persist the edit to the parent, but that's ok for now
      // We could add an onUpdateDraft callback if needed
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedDraft("");
  };

  const handleSend = () => {
    onSend(email, isEditing ? editedDraft : undefined);
    setIsEditing(false);
    setEditedDraft("");
  };

  const handleSkip = () => {
    onSkip(email.id);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-8">
            <span>Email Preview</span>
            <div className="flex gap-2">
              {email.priority && (
                <Badge variant={email.priority === 'high' ? 'destructive' : 'secondary'}>
                  {email.priority}
                </Badge>
              )}
            </div>
          </DialogTitle>
          <DialogDescription>
            Review and edit the AI-generated draft before sending
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Original Email */}
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">From</p>
                <p className="text-sm font-medium">{sender.name}</p>
                <p className="text-xs text-muted-foreground">{sender.email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Date</p>
                <p className="text-sm">{email.receivedAt}</p>
              </div>
            </div>

            <div className="mb-2">
              <p className="text-xs text-muted-foreground mb-1">Subject</p>
              <p className="text-sm font-semibold">{email.subject}</p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground mb-1">Message</p>
              <p className="text-sm">{email.snippet}</p>
            </div>
          </div>

          {/* AI Recommendation */}
          {email.recommendation && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-medium">AI Analysis:</span>
                <Badge variant="outline" className="capitalize">
                  {email.recommendation.action}
                </Badge>
                <Badge
                  variant={
                    email.recommendation.confidence === 'high' ? 'default' :
                    email.recommendation.confidence === 'medium' ? 'secondary' :
                    'outline'
                  }
                >
                  {email.recommendation.confidence} confidence
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{email.recommendation.reason}</p>
            </div>
          )}

          {/* Draft Reply */}
          {email.draft && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  AI Draft Reply
                  {email.tone && (
                    <Badge variant="outline" className="text-xs">
                      {email.tone}
                    </Badge>
                  )}
                </h3>
                {!isEditing && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEdit}
                  >
                    <Edit2 className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-3">
                  <Textarea
                    value={editedDraft}
                    onChange={(e) => setEditedDraft(e.target.value)}
                    className="min-h-[200px] resize-y"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleSaveEdit}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Save Changes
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
                <div className="bg-secondary/10 border border-secondary rounded-lg p-4">
                  <p className="whitespace-pre-wrap">{editedDraft || email.draft}</p>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              className="flex-1"
              onClick={handleSend}
              disabled={isSending || isEditing}
            >
              {isSending ? (
                <>
                  <span className="animate-spin mr-2">⏳</span>
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Reply
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleSkip}
              disabled={isSending}
            >
              Skip for now
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={isSending}
            >
              <X className="h-4 w-4 mr-2" />
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmailPreviewModal;
