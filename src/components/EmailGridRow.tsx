import { useState } from "react";
import { Send, Tag, Trash2, ChevronDown, ChevronUp, Edit2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { formatRelativeDate, formatEmailSender } from "@/lib/helpers";
import { Email } from "@/data/mockData";

interface EmailGridRowProps {
  email: Email;
  isSelected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onExecuteAction: (email: Email) => void;
  onSkip: (id: string) => void;
  onViewDraft: (email: Email) => void;
  isExecuting?: boolean;
}

const EmailGridRow = ({
  email,
  isSelected = false,
  onSelect,
  onExecuteAction,
  onSkip,
  onViewDraft,
  isExecuting = false
}: EmailGridRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const sender = formatEmailSender(email.from);
  const action = email.recommendation?.action || 'reply';

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'reply':
        return <Send className="h-3.5 w-3.5" />;
      case 'label':
        return <Tag className="h-3.5 w-3.5" />;
      case 'delete':
      case 'skip':
        return <Trash2 className="h-3.5 w-3.5" />;
      default:
        return <Send className="h-3.5 w-3.5" />;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'reply':
        return 'Reply';
      case 'label':
        return 'File';
      case 'delete':
        return 'Delete';
      case 'skip':
        return 'Skip';
      default:
        return action;
    }
  };

  const getActionEmoji = (action: string) => {
    switch (action) {
      case 'reply':
        return '💬';
      case 'label':
        return '📁';
      case 'delete':
        return '🗑️';
      case 'skip':
        return '⏭️';
      default:
        return '📧';
    }
  };

  return (
    <div className={`border-b border-border transition-colors ${isExpanded ? 'bg-muted/30' : 'hover:bg-muted/20'}`}>
      {/* Compact Row */}
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Checkbox */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect?.(email.id, checked as boolean)}
          className="shrink-0"
        />

        {/* Date Column */}
        <div className="w-20 shrink-0 text-xs text-muted-foreground">
          {formatRelativeDate(email.receivedAt)}
        </div>

        {/* From Column */}
        <div className="w-48 shrink-0">
          <div className="font-medium text-sm truncate">
            {sender.name}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {sender.email}
          </div>
        </div>

        {/* Subject Column - grows to fill space */}
        <div className="flex-1 min-w-0">
          <div className={`text-sm truncate ${!email.draft ? 'font-semibold' : ''}`}>
            {email.subject}
          </div>
          {!isExpanded && (
            <div className="text-xs text-muted-foreground truncate">
              {email.snippet}
            </div>
          )}
        </div>

        {/* AI Action Column */}
        <div className="w-48 shrink-0 flex items-center gap-2">
          <span className="text-lg">{getActionEmoji(action)}</span>
          <div className="flex-1">
            <div className="text-xs font-medium capitalize">
              {getActionLabel(action)}
            </div>
            {email.recommendation && (
              <Badge
                variant={
                  email.recommendation.confidence === 'high' ? 'default' :
                  email.recommendation.confidence === 'medium' ? 'secondary' :
                  'outline'
                }
                className="text-[10px] px-1 py-0 h-4"
              >
                {email.recommendation.confidence}
              </Badge>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="shrink-0 flex items-center gap-2">
          {action === 'reply' && email.draft && (
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs"
              onClick={() => onViewDraft(email)}
              disabled={isExecuting}
            >
              <Edit2 className="h-3.5 w-3.5 mr-1" />
              View Draft
            </Button>
          )}
          <Button
            size="sm"
            variant={action === 'reply' ? 'default' : 'secondary'}
            className="h-8 text-xs"
            onClick={() => onExecuteAction(email)}
            disabled={isExecuting}
          >
            {isExecuting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                {getActionIcon(action)}
                <span className="ml-1.5">Confirm</span>
              </>
            )}
          </Button>

          {/* Expand/Collapse */}
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          {/* Full snippet */}
          <div className="bg-background border border-border rounded-lg p-3">
            <div className="text-sm text-muted-foreground mb-2">Email preview:</div>
            <p className="text-sm">{email.snippet}</p>
          </div>

          {/* AI Recommendation */}
          {email.recommendation && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium">AI Analysis:</span>
                <Badge variant="outline" className="text-xs capitalize">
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
              <p className="text-xs text-muted-foreground">{email.recommendation.reason}</p>

              {/* Suggested labels */}
              {email.recommendation.suggestedLabels && email.recommendation.suggestedLabels.length > 0 && (
                <div className="flex items-center gap-1 mt-2 flex-wrap">
                  <span className="text-xs text-muted-foreground">Labels:</span>
                  {email.recommendation.suggestedLabels.map((label: string) => (
                    <Badge key={label} variant="outline" className="text-xs">
                      <Tag className="h-3 w-3 mr-1" />
                      {label}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Draft Preview */}
          {action === 'reply' && email.draft && (
            <div className="bg-secondary/10 border border-secondary rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium">AI Draft Reply:</span>
                {email.tone && (
                  <Badge variant="outline" className="text-xs">
                    {email.tone}
                  </Badge>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap">{email.draft}</p>
            </div>
          )}

          {/* Additional actions */}
          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSkip(email.id)}
              disabled={isExecuting}
              className="text-xs"
            >
              Skip for now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailGridRow;
