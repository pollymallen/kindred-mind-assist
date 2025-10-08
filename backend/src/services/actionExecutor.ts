import { gmailService } from './gmail.js';
import { generateDraft } from './ai.js';
import type {
  EmailAction,
  ActionMetadata,
  ReplyMetadata,
  ForwardMetadata,
  LabelMetadata,
  CalendarMetadata,
  TaskMetadata
} from '../types/audit.js';
import { auditLogDb } from '../config/database.js';

export interface ExecuteActionRequest {
  userId: number;
  emailId: string;
  emailThreadId?: string;
  emailFrom: string;
  emailSubject: string;
  emailSnippet?: string;
  action: EmailAction;
  metadata?: ActionMetadata;
  aiRecommendation?: {
    action: EmailAction;
    confidence: 'high' | 'medium' | 'low';
    reason: string;
    metadata?: ActionMetadata;
  };
}

export interface ExecuteActionResult {
  success: boolean;
  message: string;
  data?: any;
  auditLogId: number;
}

export class ActionExecutor {
  /**
   * Execute an action on an email
   */
  async execute(request: ExecuteActionRequest): Promise<ExecuteActionResult> {
    const { userId, emailId, emailThreadId, emailFrom, emailSubject, emailSnippet, action, metadata, aiRecommendation } = request;

    try {
      let result: any;
      let actualMetadata = metadata;

      switch (action) {
        case 'reply':
          result = await this.executeReply(userId, emailFrom, emailSubject, emailSnippet || '', emailThreadId, metadata as ReplyMetadata);
          break;

        case 'forward':
          result = await this.executeForward(userId, emailId, metadata as ForwardMetadata);
          break;

        case 'label':
          result = await this.executeLabel(userId, emailId, metadata as LabelMetadata);
          break;

        case 'calendar':
          result = await this.executeCalendar(userId, metadata as CalendarMetadata);
          break;

        case 'task':
          result = await this.executeTask(userId, metadata as TaskMetadata);
          break;

        case 'skip':
          result = await this.executeSkip(userId, emailId);
          break;

        default:
          throw new Error(`Unknown action: ${action}`);
      }

      // Log to audit trail
      const auditLogId = auditLogDb.create({
        userId,
        emailId,
        emailThreadId,
        emailFrom,
        emailSubject,
        emailSnippet,
        aiAction: aiRecommendation?.action || action,
        aiConfidence: aiRecommendation?.confidence || 'medium',
        aiReason: aiRecommendation?.reason || 'User-initiated action',
        aiMetadata: aiRecommendation?.metadata,
        actualAction: action,
        actualMetadata,
        userOverrode: aiRecommendation ? aiRecommendation.action !== action : false,
        userFeedback: undefined
      });

      return {
        success: true,
        message: `Successfully executed ${action} action`,
        data: result,
        auditLogId: auditLogId as number
      };
    } catch (error: any) {
      console.error('Action execution error:', error);

      // Still log the failed attempt
      const auditLogId = auditLogDb.create({
        userId,
        emailId,
        emailThreadId,
        emailFrom,
        emailSubject,
        emailSnippet,
        aiAction: aiRecommendation?.action || action,
        aiConfidence: aiRecommendation?.confidence || 'medium',
        aiReason: aiRecommendation?.reason || 'User-initiated action',
        aiMetadata: aiRecommendation?.metadata,
        actualAction: action,
        actualMetadata: { error: error.message },
        userOverrode: aiRecommendation ? aiRecommendation.action !== action : false,
        userFeedback: `Failed: ${error.message}`
      });

      return {
        success: false,
        message: `Failed to execute ${action}: ${error.message}`,
        auditLogId: auditLogId as number
      };
    }
  }

  private async executeReply(
    userId: number,
    to: string,
    subject: string,
    snippet: string,
    threadId?: string,
    metadata?: ReplyMetadata
  ) {
    let draft = metadata?.draft;

    // Generate draft if not provided
    if (!draft) {
      draft = await generateDraft({
        from: to,
        subject,
        snippet,
        tone: metadata?.tone || 'professional'
      });
    }

    // Send the email
    const result = await gmailService.sendEmail(
      userId,
      to,
      subject.startsWith('Re: ') ? subject : `Re: ${subject}`,
      draft,
      threadId
    );

    return { messageId: result.id, draft };
  }

  private async executeForward(userId: number, emailId: string, metadata?: ForwardMetadata) {
    if (!metadata?.to || metadata.to.length === 0) {
      throw new Error('Forward requires at least one recipient');
    }

    const result = await gmailService.forwardEmail(userId, emailId, metadata.to, metadata.note);
    return { forwardedTo: metadata.to, results: result };
  }

  private async executeLabel(userId: number, emailId: string, metadata?: LabelMetadata) {
    if (!metadata?.labels || metadata.labels.length === 0) {
      throw new Error('Label action requires at least one label');
    }

    // Get user's labels
    const userLabels = await gmailService.getLabels(userId);
    const labelMap = new Map(userLabels.map(l => [l.name?.toLowerCase(), l.id]));

    // Find or create label IDs
    const labelIds: string[] = [];
    for (const labelName of metadata.labels) {
      const existingLabelId = labelMap.get(labelName.toLowerCase());
      if (existingLabelId) {
        labelIds.push(existingLabelId);
      } else {
        // Create new label
        const newLabel = await gmailService.createLabel(userId, labelName);
        if (newLabel.id) {
          labelIds.push(newLabel.id);
        }
      }
    }

    // Apply labels
    await gmailService.applyLabels(userId, emailId, labelIds, metadata.removeFromInbox);

    return { appliedLabels: metadata.labels, labelIds, removedFromInbox: metadata.removeFromInbox };
  }

  private async executeCalendar(userId: number, metadata?: CalendarMetadata) {
    if (!metadata) {
      throw new Error('Calendar action requires metadata');
    }

    // TODO: Implement Google Calendar integration
    // For now, return placeholder
    return {
      message: 'Calendar integration not yet implemented',
      event: metadata
    };
  }

  private async executeTask(userId: number, metadata?: TaskMetadata) {
    if (!metadata) {
      throw new Error('Task action requires metadata');
    }

    // TODO: Implement task manager integration (Asana, etc.)
    // For now, return placeholder
    return {
      message: 'Task manager integration not yet implemented',
      task: metadata
    };
  }

  private async executeSkip(userId: number, emailId: string) {
    await gmailService.skipEmail(userId, emailId);
    return { skipped: true };
  }
}

export const actionExecutor = new ActionExecutor();
